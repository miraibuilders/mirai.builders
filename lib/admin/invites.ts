import { createHmac, randomBytes, randomUUID } from 'node:crypto';
import { auth } from '@/lib/auth';
import { escapeHtml, sendTransactionalEmail } from '@/lib/email/transport';
import { SITE_CONFIG } from '@/lib/config/site';
import type { MailResult } from '@/lib/email/transport';

export type InviteRole = 'admin' | 'editor' | 'viewer';
export type InvitableRole = InviteRole;

export interface ProvisionedAdmin {
  id: string;
  created: boolean;
}

export function appBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL || SITE_CONFIG.url).replace(/\/+$/, '');
}

export function generateInviteToken(): string {
  return randomBytes(32).toString('base64url');
}

export function hashInviteToken(token: string): string {
  const secret = process.env.BETTER_AUTH_SECRET || 'mirai-invite-hash';
  return createHmac('sha256', secret).update(token).digest('hex');
}

export function buildInviteUrl(token: string): string {
  return `${appBaseUrl()}/access/${token}`;
}

export function generateTemporaryPassword(): string {
  return randomBytes(18).toString('base64url');
}

export async function provisionAdminUser(input: {
  email: string;
  name?: string | null;
  role: InviteRole;
  password: string;
}): Promise<ProvisionedAdmin> {
  const context = await auth.$context;
  const email = input.email.trim().toLowerCase();
  const name = input.name?.trim() || email.split('@')[0];
  const hashedPassword = await context.password.hash(input.password);

  const existing = await context.internalAdapter.findUserByEmail(email);
  if (existing) {
    const userId = existing.user.id;
    const credential = await context.internalAdapter.findCredentialAccount(userId);
    if (credential) {
      await context.internalAdapter.updatePassword(userId, hashedPassword);
    } else {
      await context.internalAdapter.linkAccount({
        userId,
        providerId: 'credential',
        accountId: userId,
        password: hashedPassword,
      });
    }
    await context.internalAdapter.updateUser(userId, {
      name,
      role: input.role,
      emailVerified: true,
    });
    await context.internalAdapter.deleteUserSessions(userId);
    return { id: userId, created: false };
  }

  const created = await context.internalAdapter.createUser(
    {
      email,
      name,
      role: input.role,
      emailVerified: true,
    },
    { method: 'admin' }
  );
  await context.internalAdapter.linkAccount({
    userId: created.id,
    providerId: 'credential',
    accountId: created.id,
    password: hashedPassword,
  });
  return { id: created.id, created: true };
}

export async function sendInviteLinkEmail(input: {
  to: string;
  name?: string | null;
  link: string;
  expiresAt: Date;
  role: InviteRole;
}): Promise<MailResult> {
  const greeting = input.name?.trim() || 'there';
  const expires = input.expiresAt.toISOString();
  const safeLink = escapeHtml(input.link);
  const safeGreeting = escapeHtml(greeting);
  const safeRole = escapeHtml(input.role);

  return sendTransactionalEmail({
    to: input.to,
    subject: '[MIRAI Lab] Admin workspace access link / 管理画面アクセスリンク',
    text: `Hi ${greeting},

You have been invited to the MIRAI Lab internal workspace with the "${input.role}" role.

Open this single-use link from the device/network you want to authorize:
${input.link}

The link expires at ${expires} UTC. Opening it registers that public IP address for admin access and emails your login credentials to this address. If you did not expect this invitation, ignore this email.

---

${greeting} 様

MIRAI Lab 内部ワークスペース（権限: ${input.role}）への招待です。

アクセスを許可する端末・ネットワークから、以下の1回限りのリンクを開いてください:
${input.link}

有効期限: ${expires} UTC
リンクを開くと、そのグローバルIPアドレスが管理画面の許可リストに追加され、ログイン情報をこのメールアドレス宛に送信します。心当たりがない場合は破棄してください。

MIRAI Lab`,
    html: `<p>Hi ${safeGreeting},</p>
<p>You have been invited to the MIRAI Lab internal workspace with the <strong>${safeRole}</strong> role.</p>
<p>Open this single-use link from the device/network you want to authorize:</p>
<p><a href="${safeLink}">${safeLink}</a></p>
<p>The link expires at <strong>${escapeHtml(expires)} UTC</strong>. Opening it registers that public IP address for admin access and emails your login credentials to this address. If you did not expect this invitation, ignore this email.</p>
<hr />
<p>${safeGreeting} 様</p>
<p>MIRAI Lab 内部ワークスペース（権限: ${safeRole}）への招待です。</p>
<p>アクセスを許可する端末・ネットワークから、以下の1回限りのリンクを開いてください:</p>
<p><a href="${safeLink}">${safeLink}</a></p>
<p>有効期限: <strong>${escapeHtml(expires)} UTC</strong><br />リンクを開くと、そのグローバルIPアドレスが管理画面の許可リストに追加され、ログイン情報をこのメールアドレス宛に送信します。心当たりがない場合は破棄してください。</p>
<p>MIRAI Lab</p>`,
  });
}

export async function sendAdminCredentialsEmail(input: {
  to: string;
  name?: string | null;
  password: string;
  ipAddress: string;
}): Promise<MailResult> {
  const greeting = input.name?.trim() || 'there';
  const loginUrl = `${appBaseUrl()}/login`;
  const securityUrl = `${appBaseUrl()}/admin/security`;
  const safeGreeting = escapeHtml(greeting);
  const safeLogin = escapeHtml(loginUrl);
  const safeSecurity = escapeHtml(securityUrl);
  const safePassword = escapeHtml(input.password);
  const safeIpHint = escapeHtml(input.ipAddress.replace(/\.\d+$/, '.x'));

  return sendTransactionalEmail({
    to: input.to,
    subject: '[MIRAI Lab] Your admin login credentials / 管理画面ログイン情報',
    text: `Hi ${greeting},

Access from ${input.ipAddress} has been authorized for the MIRAI Lab internal workspace.

Login URL: ${loginUrl}
Email: ${input.to}
Temporary password: ${input.password}

Sign in, then open ${securityUrl} to register an authenticator app (TOTP). Two-factor authentication is required before the rest of the workspace unlocks.

Keep this password private. If you did not request access, contact privacy@mirai.builders immediately.

---

${greeting} 様

${input.ipAddress} からのMIRAI Lab 管理画面アクセスを許可しました。

ログインURL: ${loginUrl}
メールアドレス: ${input.to}
一時パスワード: ${input.password}

ログイン後、${securityUrl} で認証アプリ（TOTP）を登録してください。二段階認証の設定が完了するまで、他の管理画面はご利用いただけません。

パスワードは他人と共有しないでください。心当たりがない場合は、至急 privacy@mirai.builders までご連絡ください。

MIRAI Lab`,
    html: `<p>Hi ${safeGreeting},</p>
<p>Access from <code>${safeIpHint}</code> has been authorized for the MIRAI Lab internal workspace.</p>
<table role="presentation" cellpadding="6" cellspacing="0">
<tr><td><strong>Login URL</strong></td><td><a href="${safeLogin}">${safeLogin}</a></td></tr>
<tr><td><strong>Email</strong></td><td>${escapeHtml(input.to)}</td></tr>
<tr><td><strong>Temporary password</strong></td><td><code>${safePassword}</code></td></tr>
</table>
<p>Sign in, then open <a href="${safeSecurity}">${safeSecurity}</a> to register an authenticator app (TOTP). Two-factor authentication is required before the rest of the workspace unlocks.</p>
<p>Keep this password private. If you did not request access, contact <a href="mailto:privacy@mirai.builders">privacy@mirai.builders</a> immediately.</p>
<hr />
<p>${safeGreeting} 様</p>
<p><code>${safeIpHint}</code> からのMIRAI Lab 管理画面アクセスを許可しました。</p>
<p><strong>ログインURL:</strong> <a href="${safeLogin}">${safeLogin}</a><br />
<strong>メールアドレス:</strong> ${escapeHtml(input.to)}<br />
<strong>一時パスワード:</strong> <code>${safePassword}</code></p>
<p>ログイン後、<a href="${safeSecurity}">${safeSecurity}</a> で認証アプリ（TOTP）を登録してください。二段階認証の設定が完了するまで、他の管理画面はご利用いただけません。</p>
<p>パスワードは他人と共有しないでください。心当たりがない場合は、至急 <a href="mailto:privacy@mirai.builders">privacy@mirai.builders</a> までご連絡ください。</p>
<p>MIRAI Lab</p>`,
  });
}

export function newInviteId(): string {
  return randomUUID();
}
