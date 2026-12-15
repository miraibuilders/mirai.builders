import nodemailer from 'nodemailer';

export interface TransactionalEmail {
  to: string;
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
}

export interface MailResult {
  delivered: boolean;
  transport: 'smtp' | 'dry_run';
}

function smtpTransport() {
  const smtpUrl = process.env.SMTP_URL;
  if (!smtpUrl) return null;

  const url = new URL(smtpUrl);
  const user = decodeURIComponent(url.username);
  const pass = decodeURIComponent(url.password);
  const port = Number.parseInt(url.port, 10) || 587;
  const secure = url.searchParams.get('tls') === 'true';
  const requireTLS = url.searchParams.get('requireTLS') === 'true';

  return nodemailer.createTransport({
    host: url.hostname,
    port,
    secure,
    auth: user ? { user, pass } : undefined,
    ...(requireTLS && { requireTLS }),
  });
}

export async function sendTransactionalEmail(message: TransactionalEmail): Promise<MailResult> {
  const transportName = process.env.EMAIL_TRANSPORT || 'dry_run';
  const transport = smtpTransport();

  if (!transport || transportName === 'dry_run') {
    console.info('[email] dry run', { to: message.to, subject: message.subject });
    return { delivered: false, transport: 'dry_run' };
  }

  const from =
    process.env.AUTH_FROM ||
    process.env.CONTACT_FROM ||
    'MIRAI Lab <no-reply@mirai.builders>';

  await transport.sendMail({
    from,
    to: message.to,
    subject: message.subject,
    text: message.text,
    html: message.html,
    replyTo: message.replyTo || process.env.CONTACT_TO,
  });

  return { delivered: true, transport: 'smtp' };
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
