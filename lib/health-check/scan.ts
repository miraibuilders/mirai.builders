import tls from 'node:tls';
import dns from 'node:dns/promises';
import { performance } from 'node:perf_hooks';
import type { CheckResult, LighthouseSummary } from './types';

const USER_AGENT = process.env.LEADBOT_USER_AGENT || 'MIRAILabHealthCheck/1.0 (+https://mirai.builders/bot; contact: contact@mirai.builders)';
const TIMEOUT_MS = 12000;

export function gradeFromScore(score: number): string {
  if (score >= 90) return 'A';
  if (score >= 80) return 'B';
  if (score >= 65) return 'C';
  if (score >= 50) return 'D';
  return 'F';
}

async function fetchText(url: string, init: RequestInit = {}, timeoutMs = TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const started = performance.now();
  try {
    const res = await fetch(url, {
      ...init,
      redirect: 'follow',
      signal: controller.signal,
      headers: { 'User-Agent': USER_AGENT, Accept: 'text/html,application/xhtml+xml,*/*;q=0.8', ...(init.headers || {}) },
    });
    const ms = Math.round(performance.now() - started);
    const body = await res.text().catch(() => '');
    return { res, ms, body };
  } finally {
    clearTimeout(timer);
  }
}

async function fetchHead(url: string, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { method: 'HEAD', redirect: 'follow', signal: controller.signal, headers: { 'User-Agent': USER_AGENT } });
    return { status: res.status, ok: res.ok, url: res.url };
  } catch (e) {
    return { status: 0, ok: false, url, error: String((e as Error).message || e) };
  } finally {
    clearTimeout(timer);
  }
}

async function checkTls(domain: string): Promise<CheckResult> {
  return await new Promise((resolve) => {
    const socket = tls.connect({ host: domain, port: 443, servername: domain, rejectUnauthorized: false, timeout: 7000 }, () => {
      const cert = socket.getPeerCertificate() as any;
      const authorized = socket.authorized;
      const authError = (socket as any).authorizationError;
      const validTo = cert?.valid_to ? new Date(cert.valid_to) : null;
      const daysLeft = validTo ? Math.floor((validTo.getTime() - Date.now()) / 86400000) : null;
      const issuer = cert?.issuer?.O || cert?.issuer?.CN || '';
      const subject = cert?.subject?.CN || domain;
      socket.end();
      let status: CheckResult['status'] = 'pass';
      let score = 100;
      const problems: string[] = [];
      if (!authorized) { status = 'fail'; score = 20; problems.push(String(authError || 'certificate not trusted')); }
      if (daysLeft !== null && daysLeft < 0) { status = 'fail'; score = 0; problems.push('expired'); }
      else if (daysLeft !== null && daysLeft < 14) { status = 'warn'; score = Math.min(score, 55); problems.push(`expires in ${daysLeft} days`); }
      resolve({
        id: 'tls',
        label: { ja: 'SSL/TLS 証明書', en: 'SSL/TLS certificate' },
        status, score,
        summary: {
          ja: daysLeft !== null ? `証明書は${authorized ? '有効' : '要確認'}（残り${daysLeft}日）` : '証明書情報を取得できませんでした',
          en: daysLeft !== null ? `Certificate ${authorized ? 'valid' : 'needs review'} (${daysLeft} days left)` : 'Could not read certificate details',
        },
        details: `subject=${subject}; issuer=${issuer}; valid_to=${cert?.valid_to || ''}; authorized=${authorized}${problems.length ? `; issues=${problems.join(', ')}` : ''}`,
      });
    });
    socket.on('timeout', () => { socket.destroy(); resolve({ id: 'tls', label: { ja: 'SSL/TLS 証明書', en: 'SSL/TLS certificate' }, status: 'fail', score: 0, summary: { ja: 'TLS接続がタイムアウトしました', en: 'TLS connection timed out' } }); });
    socket.on('error', (err) => { resolve({ id: 'tls', label: { ja: 'SSL/TLS 証明書', en: 'SSL/TLS certificate' }, status: 'fail', score: 0, summary: { ja: 'TLS接続に失敗しました', en: 'TLS connection failed' }, details: String(err.message || err) }); });
  });
}

function checkHeaders(headers: Headers, finalUrl: string): CheckResult {
  const get = (n: string) => headers.get(n);
  const checks = [
    ['HSTS', !!get('strict-transport-security')],
    ['CSP', !!get('content-security-policy')],
    ['X-Content-Type-Options', (get('x-content-type-options') || '').toLowerCase().includes('nosniff')],
    ['Frame protection', !!get('x-frame-options') || (get('content-security-policy') || '').toLowerCase().includes('frame-ancestors')],
    ['Referrer-Policy', !!get('referrer-policy')],
    ['Permissions-Policy', !!get('permissions-policy')],
  ] as const;
  const found = checks.filter(([, ok]) => ok).map(([n]) => n);
  const missing = checks.filter(([, ok]) => !ok).map(([n]) => n);
  const notes: string[] = [];
  const server = get('server'); if (server) notes.push(`Server: ${server}`);
  const powered = get('x-powered-by'); if (powered) notes.push(`X-Powered-By: ${powered}`);
  const score = Math.round((found.length / checks.length) * 100);
  const status: CheckResult['status'] = score >= 85 ? 'pass' : score >= 50 ? 'warn' : 'fail';
  return {
    id: 'headers', label: { ja: 'セキュリティヘッダー', en: 'Security headers' }, status, score,
    summary: {
      ja: `${found.length}/${checks.length} 件の主要ヘッダーを確認。${missing.length ? `不足: ${missing.join(', ')}` : '主要項目は良好です。'}`,
      en: `${found.length}/${checks.length} key headers present.${missing.length ? ` Missing: ${missing.join(', ')}.` : ' Core headers look good.'}`,
    },
    details: [`url=${finalUrl}`, `present=${found.join(', ') || 'none'}`, `missing=${missing.join(', ') || 'none'}`, ...notes].join('\n'),
  };
}

function checkHtml(html: string, finalUrl: string): CheckResult[] {
  const lower = html.toLowerCase();
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.replace(/\s+/g, ' ').trim() || '';
  const metaDesc = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i)?.[1]
    || html.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i)?.[1] || '';
  const viewport = /<meta[^>]+name=["']viewport["']/i.test(html);
  const canonical = /<link[^>]+rel=["']canonical["']/i.test(html);
  const og = /<meta[^>]+property=["']og:/i.test(html);
  const h1 = (html.match(/<h1\b/gi) || []).length;
  const lang = html.match(/<html[^>]+lang=["']([^"']+)["']/i)?.[1] || '';
  const generator = html.match(/<meta[^>]+name=["']generator["'][^>]+content=["']([^"']*)["']/i)?.[1]
    || html.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']generator["']/i)?.[1] || '';
  const techHints: string[] = [];
  if (generator) techHints.push(`generator=${generator}`);
  if (/wp-content|wordpress/i.test(html)) techHints.push('WordPress signals');
  if (/wix\.com|wixstatic/i.test(html)) techHints.push('Wix signals');
  if (/shopify/i.test(html)) techHints.push('Shopify signals');
  if (/next\/static|__next/i.test(html)) techHints.push('Next.js signals');

  const seoScoreParts = [!!title, !!metaDesc, viewport, canonical, og, h1 === 1, !!lang];
  const seoScore = Math.round((seoScoreParts.filter(Boolean).length / seoScoreParts.length) * 100);
  const seoStatus: CheckResult['status'] = seoScore >= 85 ? 'pass' : seoScore >= 60 ? 'warn' : 'fail';
  const mixedContent = finalUrl.startsWith('https://') && /src=["']http:\/\//i.test(html);

  const seo: CheckResult = {
    id: 'seo-meta',
    label: { ja: '基本SEO / メタ情報', en: 'Basic SEO / metadata' },
    status: seoStatus, score: seoScore,
    summary: {
      ja: `title=${title ? 'あり' : 'なし'}, description=${metaDesc ? 'あり' : 'なし'}, h1=${h1}, canonical=${canonical ? 'あり' : 'なし'}`,
      en: `title=${title ? 'yes' : 'no'}, description=${metaDesc ? 'yes' : 'no'}, h1=${h1}, canonical=${canonical ? 'yes' : 'no'}`,
    },
    details: [`title=${title.slice(0, 120)}`, `description=${metaDesc.slice(0, 160)}`, `lang=${lang || 'missing'}`, `viewport=${viewport}`, `canonical=${canonical}`, `og=${og}`, `h1_count=${h1}`, ...techHints].join('\n'),
  };

  const mobileScore = viewport ? (mixedContent ? 60 : 100) : 30;
  const mobile: CheckResult = {
    id: 'mobile',
    label: { ja: 'モバイル対応シグナル', en: 'Mobile readiness signals' },
    status: mobileScore >= 85 ? 'pass' : mobileScore >= 60 ? 'warn' : 'fail',
    score: mobileScore,
    summary: {
      ja: viewport ? (mixedContent ? 'viewportはありますが、混在コンテンツの可能性があります' : 'viewport設定を確認しました') : 'viewport metaが見つかりません',
      en: viewport ? (mixedContent ? 'Viewport exists, but possible mixed-content references were found' : 'Viewport meta tag detected') : 'Viewport meta tag missing',
    },
    details: `viewport=${viewport}; mixed_content_http_refs=${mixedContent}`,
  };

  const tech: CheckResult = {
    id: 'tech',
    label: { ja: '公開技術シグナル', en: 'Exposed technology signals' },
    status: techHints.length ? 'info' : 'pass',
    score: techHints.length ? 70 : 100,
    summary: {
      ja: techHints.length ? `公開情報から技術シグナルを検出: ${techHints.join(', ')}` : '目立つCMS/フレームワーク露出シグナルは限定的でした',
      en: techHints.length ? `Detected public tech signals: ${techHints.join(', ')}` : 'No obvious CMS/framework fingerprint beyond normal public HTML',
    },
    details: techHints.join('\n') || 'no generator/cms fingerprint detected in HTML',
  };
  return [seo, mobile, tech];
}

async function checkSecurityTxt(origin: string): Promise<CheckResult> {
  const urls = [`${origin}/.well-known/security.txt`, `${origin}/security.txt`];
  for (const url of urls) {
    try {
      const { res, body } = await fetchText(url, {}, 6000);
      const looks = res.ok && /contact|expires|encryption|policy/i.test(body);
      if (looks) return { id: 'security-txt', label: { ja: 'security.txt', en: 'security.txt' }, status: 'pass', score: 100, summary: { ja: 'security.txt を確認しました', en: 'security.txt found' }, details: url };
    } catch {}
  }
  return { id: 'security-txt', label: { ja: 'security.txt', en: 'security.txt' }, status: 'info', score: 70, summary: { ja: 'security.txt は未検出（任意ですが推奨）', en: 'security.txt not found (optional but recommended)' }, details: urls.join(', ') };
}

async function checkRobotsAndSitemap(origin: string): Promise<CheckResult> {
  const robotsUrl = `${origin}/robots.txt`;
  const sitemapFromRobots: string[] = [];
  let robotsOk = false;
  let robotsNote = '';
  try {
    const { res, body } = await fetchText(robotsUrl, {}, 8000);
    robotsOk = res.ok;
    robotsNote = `robots=${res.status}`;
    for (const line of body.split(/\r?\n/)) {
      const m = line.match(/^sitemap:\s*(.+)$/i);
      if (m?.[1]) sitemapFromRobots.push(m[1].trim());
    }
  } catch (e) {
    robotsNote = `robots_error=${String((e as Error).message || e)}`;
  }
  const candidates = [...new Set([...sitemapFromRobots, `${origin}/sitemap.xml`])].slice(0, 3);
  let sitemapOk = false;
  let sitemapDetail = '';
  for (const u of candidates) {
    try {
      const { res, body } = await fetchText(u, {}, 8000);
      const looksXml = /<urlset|<sitemapindex/i.test(body);
      if (res.ok && looksXml) { sitemapOk = true; sitemapDetail = `sitemap=${u} (${res.status})`; break; }
      sitemapDetail = `sitemap_checked=${u} (${res.status})`;
    } catch (e) {
      sitemapDetail = `sitemap_error=${String((e as Error).message || e)}`;
    }
  }
  const score = (robotsOk ? 50 : 0) + (sitemapOk ? 50 : 0);
  return {
    id: 'robots-sitemap',
    label: { ja: 'robots.txt / sitemap', en: 'robots.txt / sitemap' },
    status: score >= 100 ? 'pass' : score >= 50 ? 'warn' : 'fail',
    score,
    summary: {
      ja: `${robotsOk ? 'robots.txtあり' : 'robots.txt未確認'} / ${sitemapOk ? 'sitemapあり' : 'sitemap未確認'}`,
      en: `${robotsOk ? 'robots.txt found' : 'robots.txt missing'} / ${sitemapOk ? 'sitemap found' : 'sitemap missing'}`,
    },
    details: [robotsNote, sitemapDetail, sitemapFromRobots.length ? `robots_sitemaps=${sitemapFromRobots.join(',')}` : ''].filter(Boolean).join('\n'),
  };
}

async function checkExposedPaths(origin: string): Promise<CheckResult> {
  const paths = ['/admin', '/login', '/wp-admin', '/wp-login.php', '/.env', '/.git/config', '/phpmyadmin'];
  const hits: string[] = [];
  for (const path of paths) {
    const r = await fetchHead(`${origin}${path}`, 5000);
    if ([200, 401, 403].includes(r.status)) hits.push(`${path} (${r.status})`);
  }
  const score = hits.length === 0 ? 100 : Math.max(20, 100 - hits.length * 15);
  return {
    id: 'exposure',
    label: { ja: '公開パス露出チェック', en: 'Exposed path check' },
    status: hits.length === 0 ? 'pass' : hits.some((h) => h.includes('.env') || h.includes('.git')) ? 'fail' : 'warn',
    score,
    summary: {
      ja: hits.length === 0 ? '一般的な管理/機密パスの露出は確認されませんでした' : `要確認パス: ${hits.slice(0, 4).join(', ')}`,
      en: hits.length === 0 ? 'No common admin/sensitive paths were publicly exposed' : `Paths to review: ${hits.slice(0, 4).join(', ')}`,
    },
    details: hits.length ? hits.join('\n') : `checked=${paths.join(',')}`,
  };
}

async function checkDns(domain: string): Promise<CheckResult> {
  try {
    const [a, aaaa] = await Promise.allSettled([dns.resolve4(domain), dns.resolve6(domain)]);
    const aCount = a.status === 'fulfilled' ? a.value.length : 0;
    const aaaaCount = aaaa.status === 'fulfilled' ? aaaa.value.length : 0;
    return {
      id: 'dns',
      label: { ja: 'DNS / 到達性', en: 'DNS / reachability' },
      status: aCount + aaaaCount > 0 ? 'pass' : 'fail',
      score: aCount + aaaaCount > 0 ? 100 : 0,
      summary: {
        ja: `A=${aCount} AAAA=${aaaaCount}`,
        en: `A=${aCount} AAAA=${aaaaCount}`,
      },
      details: `A=${a.status === 'fulfilled' ? a.value.join(',') : a.reason}; AAAA=${aaaa.status === 'fulfilled' ? aaaa.value.join(',') : aaaa.reason}`,
    };
  } catch (e) {
    return { id: 'dns', label: { ja: 'DNS / 到達性', en: 'DNS / reachability' }, status: 'fail', score: 0, summary: { ja: 'DNS解決に失敗しました', en: 'DNS resolution failed' }, details: String(e) };
  }
}

export async function fetchPageSpeedInsights(targetUrl: string): Promise<LighthouseSummary> {
  const endpoint = 'https://www.googleapis.com/pagespeedonline/v5/runPagespeed';
  const params = new URLSearchParams();
  params.set('url', targetUrl);
  params.set('strategy', 'mobile');
  for (const c of ['performance', 'accessibility', 'best-practices', 'seo']) params.append('category', c);
  const key = process.env.PAGESPEED_API_KEY;
  if (key) params.set('key', key);
  try {
    const res = await fetch(`${endpoint}?${params.toString()}`, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(45000) });
    const json = await res.json() as any;
    if (!res.ok) return { mode: 'mobile', error: json?.error?.message || `PSI ${res.status}` };
    const lr = json.lighthouseResult;
    const cats = lr?.categories || {};
    const audits = lr?.audits || {};
    const pick = (id: string) => audits[id]?.displayValue ?? null;
    return {
      mode: 'mobile',
      performance: cats.performance?.score != null ? Math.round(cats.performance.score * 100) : null,
      accessibility: cats.accessibility?.score != null ? Math.round(cats.accessibility.score * 100) : null,
      bestPractices: cats['best-practices']?.score != null ? Math.round(cats['best-practices'].score * 100) : null,
      seo: cats.seo?.score != null ? Math.round(cats.seo.score * 100) : null,
      fcp: pick('first-contentful-paint'),
      lcp: pick('largest-contentful-paint'),
      tbt: pick('total-blocking-time'),
      cls: pick('cumulative-layout-shift'),
      speedIndex: pick('speed-index'),
      finalUrl: lr?.finalDisplayedUrl || lr?.finalUrl || targetUrl,
      fetchedAt: new Date().toISOString(),
    };
  } catch (e) {
    return { mode: 'mobile', error: String((e as Error).message || e) };
  }
}

export async function runPassiveHealthCheck(normalizedUrl: string, domain: string): Promise<{ checks: CheckResult[]; lighthouse: LighthouseSummary; overallGrade: string; summary: { ja: string; en: string; score: number } }> {
  const origin = new URL(normalizedUrl).origin;
  const checks: CheckResult[] = [];

  const [dnsResult, tlsResult] = await Promise.all([checkDns(domain), checkTls(domain)]);
  checks.push(dnsResult, tlsResult);

  let finalUrl = normalizedUrl;
  let headers: Headers = new Headers();
  let html = '';
  let loadMs = 0;
  try {
    const page = await fetchText(normalizedUrl, {}, 15000);
    finalUrl = page.res.url || normalizedUrl;
    headers = page.res.headers;
    html = page.body;
    loadMs = page.ms;
    checks.push({
      id: 'availability',
      label: { ja: '到達性 / 応答', en: 'Availability / response' },
      status: page.res.ok ? (loadMs < 2500 ? 'pass' : 'warn') : 'fail',
      score: page.res.ok ? (loadMs < 1500 ? 100 : loadMs < 2500 ? 80 : loadMs < 4000 ? 60 : 40) : 0,
      summary: {
        ja: `HTTP ${page.res.status} / ${loadMs}ms`,
        en: `HTTP ${page.res.status} / ${loadMs}ms`,
      },
      details: `final_url=${finalUrl}; bytes=${Buffer.byteLength(html, 'utf8')}`,
    });
  } catch (e) {
    checks.push({ id: 'availability', label: { ja: '到達性 / 応答', en: 'Availability / response' }, status: 'fail', score: 0, summary: { ja: 'サイトに接続できませんでした', en: 'Could not reach the site' }, details: String((e as Error).message || e) });
  }

  if (html) {
    checks.push(checkHeaders(headers, finalUrl));
    checks.push(...checkHtml(html, finalUrl));
  } else {
    checks.push({ id: 'headers', label: { ja: 'セキュリティヘッダー', en: 'Security headers' }, status: 'fail', score: 0, summary: { ja: 'HTML取得失敗のため評価不可', en: 'Could not evaluate (page fetch failed)' } });
  }

  const [robotsSitemap, exposure, securityTxt] = await Promise.all([checkRobotsAndSitemap(origin), checkExposedPaths(origin), checkSecurityTxt(origin)]);
  checks.push(robotsSitemap, exposure, securityTxt);

  const lighthouse = await fetchPageSpeedInsights(normalizedUrl);
  if (lighthouse.performance != null) {
    checks.push({
      id: 'lighthouse',
      label: { ja: 'Lighthouse（PageSpeed Insights）', en: 'Lighthouse (PageSpeed Insights)' },
      status: (lighthouse.performance ?? 0) >= 90 ? 'pass' : (lighthouse.performance ?? 0) >= 50 ? 'warn' : 'fail',
      score: lighthouse.performance ?? 0,
      summary: {
        ja: `Perf ${lighthouse.performance} / A11y ${lighthouse.accessibility} / BP ${lighthouse.bestPractices} / SEO ${lighthouse.seo}`,
        en: `Perf ${lighthouse.performance} / A11y ${lighthouse.accessibility} / BP ${lighthouse.bestPractices} / SEO ${lighthouse.seo}`,
      },
      details: `LCP=${lighthouse.lcp || ''}; FCP=${lighthouse.fcp || ''}; TBT=${lighthouse.tbt || ''}; CLS=${lighthouse.cls || ''}; SI=${lighthouse.speedIndex || ''}`,
    });
  } else {
    checks.push({
      id: 'lighthouse',
      label: { ja: 'Lighthouse（PageSpeed Insights）', en: 'Lighthouse (PageSpeed Insights)' },
      status: 'info', score: 50,
      summary: { ja: 'Lighthouse取得は今回スキップ/失敗しました（再実行で取得可能）', en: 'Lighthouse fetch skipped/failed this run (can be retried)' },
      details: lighthouse.error || 'no data',
    });
  }

  const scored = checks.filter((c) => typeof c.score === 'number');
  const avg = Math.round(scored.reduce((s, c) => s + (c.score || 0), 0) / Math.max(1, scored.length));
  const overallGrade = gradeFromScore(avg);
  const fails = checks.filter((c) => c.status === 'fail').length;
  const warns = checks.filter((c) => c.status === 'warn').length;
  const summary = {
    score: avg,
    ja: `総合 ${overallGrade}（${avg}/100）。要対応 ${fails} 件、注意 ${warns} 件。`,
    en: `Overall ${overallGrade} (${avg}/100). ${fails} failing, ${warns} warning checks.`,
  };

  return { checks, lighthouse, overallGrade, summary };
}
