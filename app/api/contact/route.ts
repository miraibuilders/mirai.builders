import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit, validateContactInput } from '@/lib/validation';
import nodemailer from 'nodemailer';
import { randomBytes } from 'node:crypto';
import { db } from '@/db';
import { contactRequests } from '@/db/schema/contact-request';

const contactRateLimitStore = new Map<string, number[]>();

function getSmtpTransport() {
  const smtpUrl = process.env.SMTP_URL;
  if (!smtpUrl) return null;

  // Parse SMTP_URL: smtp://user:pass@host:port?tls=false&requireTLS=true
  const url = new URL(smtpUrl);
  const user = decodeURIComponent(url.username);
  const pass = decodeURIComponent(url.password);
  const host = url.hostname;
  const port = parseInt(url.port, 10) || 587;
  const searchParams = url.searchParams;
  const tls = searchParams.get('tls') === 'true';
  const requireTLS = searchParams.get('requireTLS') === 'true';

  return nodemailer.createTransport({
    host,
    port,
    secure: tls,
    auth: { user, pass },
    ...(requireTLS && { requireTLS }),
  });
}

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
    const requestId = `cr_${Date.now().toString(36)}_${randomBytes(4).toString('hex')}`;
    const { name, company, email, phone, topics, message, preferredLanguage } =
      validation.data;

    const contactTo = process.env.CONTACT_TO || 'contact@mirai.builders';
    const contactFrom = process.env.CONTACT_FROM || process.env.AUTH_FROM || 'MIRAI Lab <contact@mirai.builders>';
    const subject =
      preferredLanguage === 'en'
        ? `[MIRAI Lab] New inquiry from ${company || name} — Ticket ${ticketId}`
        : `[MIRAI Lab] お問い合わせ — ${company || name} 様 — チケット ${ticketId}`;

    const bodyText =
      preferredLanguage === 'en'
        ? `New contact form submission
Ticket: ${ticketId}
Company: ${company || '(not provided)'}
Name: ${name}
Email: ${email}
Phone: ${phone || '(not provided)'}
Topics: ${topics.join(', ')}
Preferred language: English

Message:
${message}`

        : `お問い合わせフォームより新しいお問い合わせを受け付けました
チケット: ${ticketId}
会社名: ${company || '(未記入)'}
お名前: ${name}
メールアドレス: ${email}
電話番号: ${phone || '(未記入)'}
ご相談テーマ: ${topics.join('、')}
返信言語: 日本語

メッセージ:
${message}`;

    try {
      await db.insert(contactRequests).values({
        id: requestId,
        ticketId,
        name,
        company: company || '',
        email,
        phone: phone || '',
        topics,
        message,
        preferredLanguage,
        status: 'new',
      });
    } catch (dbErr) {
      console.error('[contact] failed to persist contact request', { ticketId, err: String((dbErr as Error).message || dbErr) });
    }

    const smtpTransport = getSmtpTransport();
    const transportName = process.env.EMAIL_TRANSPORT || 'dry_run';
    if (smtpTransport && transportName !== 'dry_run') {
      await smtpTransport.sendMail({
        from: contactFrom,
        to: contactTo,
        subject,
        text: bodyText,
        replyTo: email,
      });
    } else {
      console.info('[contact] dry run', { to: contactTo, subject, ticketId });
    }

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
