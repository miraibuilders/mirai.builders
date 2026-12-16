import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
import { checkRateLimit, validateHealthCheckInput } from '@/lib/validation';
import { createHealthCheckRequest, runAndDeliverHealthCheck, checksPreview } from '@/lib/health-check/service';

const rateLimitStore = new Map<string, number[]>();

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local-client';
    const rl = checkRateLimit(rateLimitStore, `hc:${ip}`, Date.now(), 6, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        {
          message: {
            ja: '短時間に送信が集中しています。1分ほどおいて再度お試しください。',
            en: 'Too many requests. Please wait a minute and try again.',
          },
        },
        { status: 429 }
      );
    }

    const body = await req.json();
    const validation = validateHealthCheckInput({
      url: String(body?.url ?? ''),
      email: String(body?.email ?? ''),
      honeypot: typeof body?.honeypot === 'string' ? body.honeypot : '',
    });

    if (!validation.ok || !validation.data) {
      return NextResponse.json({ errors: validation.errors }, { status: 400 });
    }

    const locale = body?.locale === 'en' ? 'en' : 'ja';
    let row;
    try {
      row = await createHealthCheckRequest({
        domain: validation.data.domain,
        normalizedUrl: validation.data.normalizedUrl,
        email: validation.data.email,
        locale,
        requestedIp: ip,
        userAgent: req.headers.get('user-agent'),
      });
    } catch (e) {
      const msg = String((e as Error).message || e);
      if (msg.includes('private_') || msg.includes('invalid_host') || msg.includes('dns_not_found')) {
        return NextResponse.json({ errors: { url: { ja: '公開された有効なURLを入力してください。', en: 'Please enter a valid public URL.' } } }, { status: 400 });
      }
      throw e;
    }

    // Vercel/GitHub Actions cron will process queue; also attempt a short same-request run for immediate UX.
    const wait = (process.env.VERCEL ? 8000 : 20000);
    try {
      await Promise.race([
        runAndDeliverHealthCheck(row.id),
        new Promise((_, reject) => setTimeout(() => reject(new Error('scan_timeout')), wait)),
      ]);
    } catch (err) {
      console.warn('[health-check] deferred to queue', { referenceId: row.referenceId, err: String((err as Error).message || err) });
    }

    return NextResponse.json(
      {
        status: 'queued',
        referenceId: row.referenceId,
        domain: row.domain,
        normalizedUrl: row.normalizedUrl,
        email: row.email,
        checks: checksPreview(),
        reportToken: row.reportToken,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('[health-check] request failed', err);
    return NextResponse.json(
      {
        message: {
          ja: 'リクエストの処理中に問題が発生しました。時間をおいて再度お試しください。',
          en: 'We could not process your request right now. Please try again shortly.',
        },
      },
      { status: 500 }
    );
  }
}
