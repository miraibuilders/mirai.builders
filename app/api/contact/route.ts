import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit, validateContactInput } from '@/lib/validation';

const contactRateLimitStore = new Map<string, number[]>();

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local-client';
    const rl = checkRateLimit(
      contactRateLimitStore,
      `contact:${ip}`,
      Date.now(),
      5,
      60_000
    );
    if (!rl.allowed) {
      return NextResponse.json(
        {
          message: {
            ja: '送信回数の上限に達しました。少し時間をおいて再度お試しください。',
            en: 'Rate limit reached. Please wait a moment before sending again.',
          },
        },
        { status: 429 }
      );
    }

    const body = await req.json();
    const validation = validateContactInput({
      name: String(body?.name ?? ''),
      company: String(body?.company ?? ''),
      email: String(body?.email ?? ''),
      phone: typeof body?.phone === 'string' ? body.phone : undefined,
      topics: Array.isArray(body?.topics) ? body.topics : [],
      message: String(body?.message ?? ''),
      preferredLanguage: body?.preferredLanguage === 'en' ? 'en' : 'ja',
      privacyConsent: body?.privacyConsent === true,
      honeypot: typeof body?.honeypot === 'string' ? body.honeypot : '',
    });

    if (!validation.ok || !validation.data) {
      return NextResponse.json({ errors: validation.errors }, { status: 400 });
    }

    const ticketId = `MR-${Date.now().toString(36).toUpperCase()}`;

    return NextResponse.json(
      {
        status: 'received',
        ticketId,
        company: validation.data.company,
        preferredLanguage: validation.data.preferredLanguage,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      {
        message: {
          ja: '送信データの読み取りに失敗しました。',
          en: 'Invalid request payload.',
        },
      },
      { status: 400 }
    );
  }
}
