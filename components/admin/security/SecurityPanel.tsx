'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import QRCode from 'qrcode';
import {
  CheckCircle2,
  Clipboard,
  Download,
  KeyRound,
  Loader2,
  LockKeyhole,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { authClient } from '@/lib/auth-client';

type InviteStatus = 'active' | 'used' | 'expired' | 'revoked';
type InviteRole = 'admin' | 'editor' | 'viewer';

interface InviteRow {
  id: string;
  email: string;
  name: string | null;
  role: InviteRole;
  note: string | null;
  status: InviteStatus;
  createdAt: string;
  expiresAt: string;
  consumedAt: string | null;
  consumedIp: string | null;
  revokedAt: string | null;
}

interface AllowlistRow {
  id: string;
  ipAddress: string;
  label: string | null;
  active: boolean;
  addedAt: string;
  expiresAt: string | null;
}

interface CreatedInvite {
  email: string;
  role: InviteRole;
  link: string;
  qrDataUrl: string;
  delivery: { delivered: boolean; transport: string; error?: string } | null;
}

function fmt(value: string | null | undefined) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'UTC',
  }).format(date) + ' UTC';
}

function copyText(value: string) {
  void navigator.clipboard?.writeText(value);
}

export function SecurityPanel({
  email,
  twoFactorEnabledInitial,
  currentIp,
}: {
  email: string;
  twoFactorEnabledInitial: boolean;
  currentIp: string;
}) {
  const router = useRouter();
  const [enabled, setEnabled] = useState(twoFactorEnabledInitial);
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [setup, setSetup] = useState<{ totpUri: string; qrDataUrl: string; backupCodes: string[] } | null>(null);
  const [backupCodes, setBackupCodes] = useState<string[] | null>(null);
  const [passwordChange, setPasswordChange] = useState({ current: '', next: '', confirm: '' });

  const [invites, setInvites] = useState<InviteRow[]>([]);
  const [allowlist, setAllowlist] = useState<AllowlistRow[]>([]);
  const [accessLoading, setAccessLoading] = useState(true);
  const [created, setCreated] = useState<CreatedInvite | null>(null);
  const [inviteForm, setInviteForm] = useState({
    email: '',
    name: '',
    role: 'editor' as InviteRole,
    expiresInHours: 24,
    sendEmail: false,
  });

  const loadAccess = useCallback(async () => {
    setAccessLoading(true);
    try {
      const [inviteRes, ipRes] = await Promise.all([
        fetch('/api/admin/invites', { cache: 'no-store' }),
        fetch('/api/leadbot/admin-ips', { cache: 'no-store' }),
      ]);
      const inviteData = await inviteRes.json().catch(() => ({}));
      const ipData = await ipRes.json().catch(() => ({}));
      if (inviteRes.ok) setInvites(inviteData.invites || []);
      if (ipRes.ok) setAllowlist(ipData.ips || []);
    } finally {
      setAccessLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadAccess();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadAccess]);

  const startEnable = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    try {
      const res = (await authClient.twoFactor.enable({ password })) as any;
      if (res?.error) {
        setError(res.error.message || 'Could not start two-factor setup. Check your password.');
        return;
      }
      const data = res?.data ?? res;
      const qrDataUrl = await QRCode.toDataURL(data.totpURI, {
        errorCorrectionLevel: 'M',
        margin: 2,
        width: 320,
      });
      setSetup({
        totpUri: data.totpURI,
        qrDataUrl,
        backupCodes: data.backupCodes || [],
      });
      setPassword('');
    } catch {
      setError('Could not start two-factor setup.');
    } finally {
      setBusy(false);
    }
  };

  const confirmEnable = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    try {
      const res = (await authClient.twoFactor.verifyTotp({ code: code.trim() })) as any;
      if (res?.error) {
        setError(res.error.message || 'Invalid authenticator code.');
        return;
      }
      setEnabled(true);
      setBackupCodes(setup?.backupCodes || []);
      setSetup(null);
      setCode('');
      setNotice('Two-factor authentication is now enabled.');
      router.refresh();
    } catch {
      setError('Could not verify the authenticator code.');
    } finally {
      setBusy(false);
    }
  };

  const disableTwoFactor = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    try {
      const res = (await authClient.twoFactor.disable({ password })) as any;
      if (res?.error) {
        setError(res.error.message || 'Could not disable two-factor authentication.');
        return;
      }
      setEnabled(false);
      setBackupCodes(null);
      setPassword('');
      setNotice('Two-factor authentication has been disabled.');
      router.refresh();
    } catch {
      setError('Could not disable two-factor authentication.');
    } finally {
      setBusy(false);
    }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (passwordChange.next !== passwordChange.confirm) {
      setError('新しいパスワードが一致しません。');
      return;
    }
    if (passwordChange.next.length < 12) {
      setError('新しいパスワードは12文字以上にしてください。');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword: passwordChange.current,
          newPassword: passwordChange.next,
          revokeOtherSessions: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.message || data?.error || 'Could not change the password.');
        return;
      }
      setPasswordChange({ current: '', next: '', confirm: '' });
      setNotice('Password changed. Other sessions were signed out.');
      router.refresh();
    } catch {
      setError('Could not change the password.');
    } finally {
      setBusy(false);
    }
  };

  const createInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setCreated(null);
    setBusy(true);
    try {
      const res = await fetch('/api/admin/invites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(inviteForm),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || 'Could not create the access link.');
        return;
      }
      setCreated({
        email: data.invite.email,
        role: data.invite.role,
        link: data.link,
        qrDataUrl: data.qrDataUrl,
        delivery: data.delivery,
      });
      setInviteForm({ email: '', name: '', role: 'editor', expiresInHours: 24, sendEmail: false });
      setNotice('Single-use access link created.');
      await loadAccess();
    } catch {
      setError('Could not create the access link.');
    } finally {
      setBusy(false);
    }
  };

  const revokeInvite = async (id: string) => {
    setError('');
    setNotice('');
    try {
      const res = await fetch(`/api/admin/invites?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || 'Could not revoke invite.');
        return;
      }
      setNotice('Invite revoked.');
      await loadAccess();
    } catch {
      setError('Could not revoke invite.');
    }
  };

  const addCurrentIp = async () => {
    if (!currentIp) return;
    setError('');
    setNotice('');
    try {
      const res = await fetch('/api/leadbot/admin-ips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ipAddress: currentIp, label: 'Owner / current device' }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || 'Could not add this IP.');
        return;
      }
      setNotice('Current IP added to the allowlist.');
      await loadAccess();
    } catch {
      setError('Could not add this IP.');
    }
  };

  const removeIp = async (id: string) => {
    setError('');
    setNotice('');
    try {
      const res = await fetch(`/api/leadbot/admin-ips?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data?.error || 'Could not remove the IP.');
        return;
      }
      setNotice('IP removed from the allowlist.');
      await loadAccess();
    } catch {
      setError('Could not remove the IP.');
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}
      {notice && (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-[#D4E0F5] bg-white p-5 shadow-[0_1px_2px_rgba(10,21,48,0.03)]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1F55D6]">
                Two-factor authentication
              </p>
              <h2 className="mt-1 font-display text-lg font-semibold text-[#0A1530]">
                {enabled ? 'TOTP is active' : 'Set up an authenticator app'}
              </h2>
            </div>
            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${enabled ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${enabled ? 'bg-emerald-500' : 'bg-amber-500'}`} />
              {enabled ? 'Enabled' : 'Required'}
            </span>
          </div>

          {!enabled && !setup && (
            <form onSubmit={startEnable} className="mt-4 space-y-3">
              <p className="text-sm text-[#4C5E7D]">
                Confirm your password, then scan the QR code with 1Password, Google Authenticator, or Authy. Admin access stays locked until enrollment is complete.
              </p>
              <label className="block text-xs font-semibold text-[#3B4E6E]" htmlFor="security-password">
                Current password
              </label>
              <input
                id="security-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#C9D8F5] bg-white px-3 text-sm text-[#0A1530] focus:outline-none focus:ring-2 focus:ring-[#2A6BFF]/30"
              />
              <button
                type="submit"
                disabled={busy || !password}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#2A6BFF] px-4 text-sm font-semibold text-white hover:bg-[#1F55D6] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <KeyRound className="h-4 w-4" aria-hidden="true" />}
                Start setup
              </button>
            </form>
          )}

          {!enabled && setup && (
            <form onSubmit={confirmEnable} className="mt-4 space-y-4">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={setup.qrDataUrl} alt="Authenticator QR code" className="h-40 w-40 rounded-xl border border-[#E5EEFB] bg-white p-2" />
                <div className="min-w-0 space-y-2 text-sm text-[#4C5E7D]">
                  <p className="font-semibold text-[#0A1530]">1. Scan this QR code</p>
                  <p>2. Enter the 6-digit code from the app to finish enrollment.</p>
                  <button
                    type="button"
                    onClick={() => copyText(setup.totpUri)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1F55D6] hover:underline"
                  >
                    <Clipboard className="h-3.5 w-3.5" aria-hidden="true" />
                    Copy otpauth URI
                  </button>
                </div>
              </div>
              <label className="block text-xs font-semibold text-[#3B4E6E]" htmlFor="security-totp">
                Authenticator code
              </label>
              <input
                id="security-totp"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className="h-10 w-full rounded-lg border border-[#C9D8F5] bg-white px-3 font-mono-code text-sm tracking-[0.3em] text-[#0A1530] focus:outline-none focus:ring-2 focus:ring-[#2A6BFF]/30"
                placeholder="123456"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  disabled={busy || code.length !== 6}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#2A6BFF] px-4 text-sm font-semibold text-white hover:bg-[#1F55D6] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <ShieldCheck className="h-4 w-4" aria-hidden="true" />}
                  Verify and enable
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSetup(null);
                    setCode('');
                  }}
                  className="inline-flex h-10 items-center rounded-lg border border-[#C9D8F5] px-4 text-sm font-medium text-[#3B4E6E] hover:bg-[#F1F5FC]"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {enabled && (
            <form onSubmit={disableTwoFactor} className="mt-4 space-y-3">
              <p className="text-sm text-[#4C5E7D]">
                Login now requires your password plus a 6-digit authenticator code. Disabling this weakens admin security.
              </p>
              <label className="block text-xs font-semibold text-[#3B4E6E]" htmlFor="security-disable-password">
                Current password to disable
              </label>
              <input
                id="security-disable-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#C9D8F5] bg-white px-3 text-sm text-[#0A1530] focus:outline-none focus:ring-2 focus:ring-[#2A6BFF]/30"
              />
              <button
                type="submit"
                disabled={busy || !password}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 text-sm font-semibold text-rose-700 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <LockKeyhole className="h-4 w-4" aria-hidden="true" />}
                Disable 2FA
              </button>
            </form>
          )}

          {backupCodes && backupCodes.length > 0 && (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-amber-800">
                  Backup codes — save these now
                </p>
                <button
                  type="button"
                  onClick={() => copyText(backupCodes.join('\n'))}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-900 hover:underline"
                >
                  <Clipboard className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy all
                </button>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 font-mono-code text-xs text-amber-950">
                {backupCodes.map((backupCode) => (
                  <span key={backupCode} className="rounded bg-white/70 px-2 py-1.5">{backupCode}</span>
                ))}
              </div>
              <p className="mt-2 text-xs text-amber-900/80">Each code works once. They will not be shown again.</p>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-[#D4E0F5] bg-white p-5 shadow-[0_1px_2px_rgba(10,21,48,0.03)]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1F55D6]">
                Network allowlist
              </p>
              <h2 className="mt-1 font-display text-lg font-semibold text-[#0A1530]">
                Only approved IPs reach login
              </h2>
            </div>
            <button
              type="button"
              onClick={() => void loadAccess()}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#C9D8F5] px-2.5 text-xs font-medium text-[#3B4E6E] hover:bg-[#F1F5FC]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${accessLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
              Refresh
            </button>
          </div>

          <div className="mt-4 rounded-xl border border-[#E5EEFB] bg-[#F7FAFF] px-4 py-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5B6B86]">Your current IP</p>
            <p className="mt-1 font-mono-code text-sm font-semibold text-[#0A1530]">{currentIp || 'Unknown'}</p>
            <button
              type="button"
              onClick={addCurrentIp}
              disabled={!currentIp}
              className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#1F55D6] hover:underline disabled:opacity-50"
            >
              <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
              Add this IP to the allowlist
            </button>
          </div>

          <ul className="mt-4 divide-y divide-[#E9F0FA]">
            {allowlist.length === 0 && (
              <li className="py-4 text-sm text-[#6E84A8]">No database IP entries yet. The owner IP can also be set with <code>ADMIN_ALLOWED_IPS</code>.</li>
            )}
            {allowlist.map((entry) => (
              <li key={entry.id} className="flex items-start justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="font-mono-code text-xs font-semibold text-[#0A1530]">{entry.ipAddress}</p>
                  <p className="mt-0.5 text-[11px] text-[#6E84A8]">
                    {entry.label || 'No label'} · added {fmt(entry.addedAt)}
                    {entry.expiresAt ? ` · expires ${fmt(entry.expiresAt)}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void removeIp(entry.id)}
                  aria-label={`Remove ${entry.ipAddress}`}
                  className="rounded-lg p-1.5 text-[#6E84A8] hover:bg-rose-50 hover:text-rose-700"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="rounded-2xl border border-[#D4E0F5] bg-white p-5 shadow-[0_1px_2px_rgba(10,21,48,0.03)]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1F55D6]">
              Password
            </p>
            <h2 className="mt-1 font-display text-lg font-semibold text-[#0A1530]">
              Change your password
            </h2>
            <p className="mt-1 text-sm text-[#4C5E7D]">
              Use at least 12 characters. Changing the password signs out your other sessions.
            </p>
          </div>
        </div>
        <form onSubmit={changePassword} className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#3B4E6E]" htmlFor="password-current">Current password</label>
            <input
              id="password-current"
              type="password"
              required
              autoComplete="current-password"
              value={passwordChange.current}
              onChange={(e) => setPasswordChange((v) => ({ ...v, current: e.target.value }))}
              className="h-10 w-full rounded-lg border border-[#C9D8F5] bg-white px-3 text-sm text-[#0A1530] focus:outline-none focus:ring-2 focus:ring-[#2A6BFF]/30"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#3B4E6E]" htmlFor="password-next">New password</label>
            <input
              id="password-next"
              type="password"
              required
              minLength={12}
              autoComplete="new-password"
              value={passwordChange.next}
              onChange={(e) => setPasswordChange((v) => ({ ...v, next: e.target.value }))}
              className="h-10 w-full rounded-lg border border-[#C9D8F5] bg-white px-3 text-sm text-[#0A1530] focus:outline-none focus:ring-2 focus:ring-[#2A6BFF]/30"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#3B4E6E]" htmlFor="password-confirm">Confirm new password</label>
            <input
              id="password-confirm"
              type="password"
              required
              minLength={12}
              autoComplete="new-password"
              value={passwordChange.confirm}
              onChange={(e) => setPasswordChange((v) => ({ ...v, confirm: e.target.value }))}
              className="h-10 w-full rounded-lg border border-[#C9D8F5] bg-white px-3 text-sm text-[#0A1530] focus:outline-none focus:ring-2 focus:ring-[#2A6BFF]/30"
            />
          </div>
          <div className="flex items-end md:col-span-3">
            <button
              type="submit"
              disabled={busy || !passwordChange.current || passwordChange.next.length < 12 || passwordChange.next !== passwordChange.confirm}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#2A6BFF] px-4 text-sm font-semibold text-white hover:bg-[#1F55D6] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <KeyRound className="h-4 w-4" aria-hidden="true" />}
              Update password
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-[#D4E0F5] bg-white p-5 shadow-[0_1px_2px_rgba(10,21,48,0.03)]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1F55D6]">
              Access invitations
            </p>
            <h2 className="mt-1 font-display text-lg font-semibold text-[#0A1530]">
              Create a single-use link and QR code
            </h2>
            <p className="mt-1 text-sm text-[#4C5E7D]">
              The link only grants the IP that confirms it. Credentials are emailed to the invited address after confirmation.
            </p>
          </div>
        </div>

        <form onSubmit={createInvite} className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-4">
            <label className="mb-1 block text-xs font-semibold text-[#3B4E6E]" htmlFor="invite-email">Email</label>
            <input
              id="invite-email"
              type="email"
              required
              value={inviteForm.email}
              onChange={(e) => setInviteForm((v) => ({ ...v, email: e.target.value }))}
              className="h-10 w-full rounded-lg border border-[#C9D8F5] bg-white px-3 text-sm text-[#0A1530] focus:outline-none focus:ring-2 focus:ring-[#2A6BFF]/30"
              placeholder="engineer@example.com"
            />
          </div>
          <div className="md:col-span-3">
            <label className="mb-1 block text-xs font-semibold text-[#3B4E6E]" htmlFor="invite-name">Name</label>
            <input
              id="invite-name"
              value={inviteForm.name}
              onChange={(e) => setInviteForm((v) => ({ ...v, name: e.target.value }))}
              className="h-10 w-full rounded-lg border border-[#C9D8F5] bg-white px-3 text-sm text-[#0A1530] focus:outline-none focus:ring-2 focus:ring-[#2A6BFF]/30"
              placeholder="Optional"
            />
          </div>
          <div className="md:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-[#3B4E6E]" htmlFor="invite-role">Role</label>
            <select
              id="invite-role"
              value={inviteForm.role}
              onChange={(e) => setInviteForm((v) => ({ ...v, role: e.target.value as InviteRole }))}
              className="h-10 w-full rounded-lg border border-[#C9D8F5] bg-white px-3 text-sm text-[#0A1530] focus:outline-none focus:ring-2 focus:ring-[#2A6BFF]/30"
            >
              <option value="editor">Editor</option>
              <option value="viewer">Viewer</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div className="md:col-span-1">
            <label className="mb-1 block text-xs font-semibold text-[#3B4E6E]" htmlFor="invite-hours">Hours</label>
            <input
              id="invite-hours"
              type="number"
              min={1}
              max={168}
              value={inviteForm.expiresInHours}
              onChange={(e) => setInviteForm((v) => ({ ...v, expiresInHours: Number(e.target.value) || 24 }))}
              className="h-10 w-full rounded-lg border border-[#C9D8F5] bg-white px-3 text-sm text-[#0A1530] focus:outline-none focus:ring-2 focus:ring-[#2A6BFF]/30"
            />
          </div>
          <div className="flex items-end md:col-span-2">
            <button
              type="submit"
              disabled={busy || !inviteForm.email}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#2A6BFF] px-4 text-sm font-semibold text-white hover:bg-[#1F55D6] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <QrCode className="h-4 w-4" aria-hidden="true" />}
              Create link
            </button>
          </div>
          <label className="flex items-center gap-2 text-xs text-[#3B4E6E] md:col-span-12">
            <input
              type="checkbox"
              checked={inviteForm.sendEmail}
              onChange={(e) => setInviteForm((v) => ({ ...v, sendEmail: e.target.checked }))}
              className="h-4 w-4 rounded border-[#C9D8F5]"
            />
            Also email the invite link now
          </label>
        </form>

        {created && (
          <div className="mt-5 grid grid-cols-1 gap-4 rounded-xl border border-[#C9D8F5] bg-[#F7FAFF] p-4 sm:grid-cols-[160px_minmax(0,1fr)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={created.qrDataUrl} alt={`QR code for ${created.email}`} className="h-40 w-40 rounded-xl border border-[#E5EEFB] bg-white p-2" />
            <div className="min-w-0 space-y-2">
              <div className="flex items-center gap-2 text-emerald-700">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <p className="text-xs font-semibold uppercase tracking-[0.12em]">Link ready</p>
              </div>
              <p className="text-sm font-semibold text-[#0A1530]">{created.email} · {created.role}</p>
              <p className="break-all rounded-lg border border-[#E5EEFB] bg-white px-3 py-2 font-mono-code text-[11px] text-[#3B4E6E]">
                {created.link}
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => copyText(created.link)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#C9D8F5] bg-white px-3 text-xs font-semibold text-[#3B4E6E] hover:bg-[#F1F5FC]"
                >
                  <Clipboard className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy link
                </button>
                <a
                  href={created.qrDataUrl}
                  download={`mirai-access-${created.email}.png`}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#C9D8F5] bg-white px-3 text-xs font-semibold text-[#3B4E6E] hover:bg-[#F1F5FC]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Download QR
                </a>
                <button
                  type="button"
                  onClick={() => setCreated(null)}
                  className="inline-flex h-8 items-center rounded-lg px-3 text-xs font-medium text-[#5B6B86] hover:bg-[#EEF4FD]"
                >
                  Clear
                </button>
              </div>
              {created.delivery && (
                <p className={`text-xs ${created.delivery.delivered ? 'text-emerald-700' : 'text-amber-700'}`}>
                  {created.delivery.delivered
                    ? 'Invite email delivered.'
                    : created.delivery.error || 'Invite created, but email was not delivered. Copy or share the link manually.'}
                </p>
              )}
            </div>
          </div>
        )}

        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#E5EEFB] text-[11px] uppercase tracking-[0.12em] text-[#6E84A8]">
                <th className="py-2 pr-4 font-semibold">Recipient</th>
                <th className="py-2 pr-4 font-semibold">Role</th>
                <th className="py-2 pr-4 font-semibold">Status</th>
                <th className="py-2 pr-4 font-semibold">Created</th>
                <th className="py-2 pr-4 font-semibold">Expires</th>
                <th className="py-2 text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody>
              {invites.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-sm text-[#6E84A8]">No invitations yet.</td>
                </tr>
              )}
              {invites.map((invite) => (
                <tr key={invite.id} className="border-b border-[#F0F5FC] last:border-0">
                  <td className="py-3 pr-4">
                    <p className="font-semibold text-[#0A1530]">{invite.email}</p>
                    {invite.name && <p className="text-[11px] text-[#6E84A8]">{invite.name}</p>}
                  </td>
                  <td className="py-3 pr-4 capitalize text-[#3B4E6E]">{invite.role}</td>
                  <td className="py-3 pr-4 capitalize">
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      invite.status === 'active'
                        ? 'bg-blue-50 text-blue-700'
                        : invite.status === 'used'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                    }`}>
                      {invite.status}
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-xs text-[#5B6B86]">{fmt(invite.createdAt)}</td>
                  <td className="py-3 pr-4 text-xs text-[#5B6B86]">{fmt(invite.expiresAt)}</td>
                  <td className="py-3 text-right">
                    {invite.status === 'active' ? (
                      <button
                        type="button"
                        onClick={() => void revokeInvite(invite.id)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 hover:underline"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Revoke
                      </button>
                    ) : (
                      <span className="text-xs text-[#9AB0D1]">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
