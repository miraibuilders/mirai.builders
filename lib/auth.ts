import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { twoFactor } from 'better-auth/plugins';
import { db, schema } from '@/db';
import { escapeHtml, sendTransactionalEmail } from '@/lib/email/transport';

export const auth = betterAuth({
  secret: process.env.BETTER_AUTH_SECRET!,
  baseURL: process.env.BETTER_AUTH_URL || 'http://localhost:3000',
  database: drizzleAdapter(db, {
    provider: 'pg',
    schema,
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
    resetPasswordTokenExpiresIn: 60 * 30,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      const safeUrl = escapeHtml(url);
      await sendTransactionalEmail({
        to: user.email,
        subject: '[MIRAI Lab] Reset your admin password / 管理画面パスワード再設定',
        text: `Password reset requested for ${user.email}.\n\nOpen this link within 30 minutes:\n${url}\n\nIf you did not request this, ignore this email.\n\nパスワード再設定のリクエストを受け付けました。\n30分以内に以下のリンクを開いてください:\n${url}\n\n心当たりがない場合は、このメールを破棄してください。`,
        html: `<p>Password reset requested for <strong>${escapeHtml(user.email)}</strong>.</p><p>Open this link within 30 minutes:</p><p><a href="${safeUrl}">${safeUrl}</a></p><p>If you did not request this, ignore this email.</p><hr /><p>${escapeHtml(user.name || user.email)} 様</p><p>パスワード再設定のリクエストを受け付けました。</p><p>30分以内に以下のリンクを開いてください:</p><p><a href="${safeUrl}">${safeUrl}</a></p><p>心当たりがない場合は、このメールを破棄してください。</p>`,
      });
    },
  },
  user: {
    additionalFields: {
      role: {
        type: 'string',
        required: false,
        defaultValue: 'viewer',
        input: false,
      },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
  plugins: [
    twoFactor({
      issuer: 'MIRAI Lab',
      totpOptions: {
        digits: 6,
        period: 30,
        backupCodes: { amount: 10, length: 10, storeBackupCodes: 'encrypted' },
      },
      accountLockout: {
        enabled: true,
        maxFailedAttempts: 5,
        durationSeconds: 900,
      },
    }),
  ],
  advanced: {
    crossSubDomainCookies: { enabled: false },
  },
  logging: {
    level: process.env.NODE_ENV === 'development' ? 'debug' : 'warn',
  },
});

export type AuthSession = Awaited<ReturnType<typeof auth.api.getSession>>;
