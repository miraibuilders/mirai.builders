import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit, validateHealthCheckInput } from '@/lib/validation';

const rateLimitStore = new Map<string, number[]>();

const QUEUED_CHECKS = [
  { id: 'ssl', ja: 'SSL / TLS 証明書と暗号強度', en: 'SSL / TLS & cipher configuration' },
  { id: 'cms', ja: 'CMS・公開フレームワークのバージョン確認', en: 'Exposed CMS & framework versions' },
  { id: 'speed', ja: '表示速度・Core Web Vitals 計測', en: 'Page speed & Core Web Vitals' },
  { id: 'mobile', ja: 'スマートフォン表示・導線の確認', en: 'Mobile viewport & tap readiness' },
  { id: 'admin', ja: '管理画面パスや不要な公開面の点検', en: 'Exposed admin paths & security headers' },
];

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local-client';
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

    const referenceId = `HC-${Date.now().toString(36).toUpperCase()}`;

    return NextResponse.json(
      {
        status: 'queued',
        referenceId,
        domain: validation.data.domain,
        normalizedUrl: validation.data.normalizedUrl,
        email: validation.data.email,
        checks: QUEUED_CHECKS,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      {
        message: {
          ja: 'リクエストの形式が正しくありません。',
          en: 'Invalid request payload.',
        },
      },
      { status: 400 }
    );
  }
}
