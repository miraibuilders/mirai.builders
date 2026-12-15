'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, ArrowRight, FileText, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { HorizonSymbol } from '@/components/brand/HorizonMark';
import { AdminStoreProvider, useAdminStore } from '@/components/admin/AdminStoreProvider';
import { Banner, Button, FormField, Input } from '@/components/admin/ui';

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, login, completeTwoFactor } = useAdminStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'credentials' | 'two_factor'>('credentials');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  const rawNext = searchParams.get('next') || '/dashboard';
  const safeNext = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/dashboard';
  const resetDone = searchParams.get('reset') === '1';

  const completeLogin = async (targetEmail: string, targetPassword: string) => {
    setError('');
    setPending(true);
    try {
      const result = await login(targetEmail, targetPassword);
      if (result === 'two_factor_required') {
        setStep('two_factor');
        return;
      }
      if (result === 'error') {
        setError('メールアドレスまたはパスワードが正しくありません。');
        return;
      }
      router.push(safeNext);
    } finally {
      setPending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void completeLogin(email, password);
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setPending(true);
    try {
      const ok = await completeTwoFactor(code);
      if (!ok) {
        setError('認証コードが正しくないか、有効期限が切れています。');
        return;
      }
      router.push(safeNext);
    } finally {
      setPending(false);
    }
  };

  return (
    <main className="container max-w-none min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#F5F8FD] text-[#0A1530]">
      {/* Left Orbital Dawn Brand Panel */}
      <section className="relative lg:col-span-6 overflow-hidden bg-[#030916] text-[#F5F8FD] px-7 py-10 sm:px-12 lg:px-16 flex flex-col justify-between min-h-[280px]">
        {/* Atmospheric Curved Horizon */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 90% 55% at 45% 78%, rgba(42,107,255,0.34) 0%, rgba(13,42,107,0.36) 40%, #030916 100%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[72%] w-[160%] aspect-square -translate-x-1/2 rounded-full bg-[#030A1A]"
          style={{
            borderTop: '2px solid rgba(190, 224, 255, 0.85)',
            boxShadow:
              '0 -4px 18px rgba(245, 248, 253, 0.48), 0 -20px 64px rgba(38, 154, 217, 0.46), inset 0 18px 50px rgba(38, 154, 217, 0.18)',
          }}
        />

        <div className="relative z-10 flex items-center justify-between">
          <Link href="/" className="inline-flex items-center">
            <HorizonSymbol className="h-7" surface="dark" />
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-[#9AB0D1] hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to site</span>
          </Link>
        </div>

        <div className="relative z-10 my-10 lg:my-auto max-w-md space-y-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7FA6FF]">
            INTERNAL OPERATIONS CONSOLE
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-medium leading-[1.15] text-white text-balance">
            CRM, print-ready PDFs, email templates, and CMS in one desk.
          </h2>
          <p className="text-sm text-[#B4C4DE] leading-relaxed">
            Manage incoming website health checks, issue Japan Qualified Invoices and receipts,
            and coordinate client proposals directly—frontend preview backed locally in your browser.
          </p>

          <div className="hidden sm:grid grid-cols-2 gap-3 pt-3 text-xs text-[#CFE0FA]">
            <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5">
              <Users className="w-4 h-4 text-[#7FA6FF] shrink-0" aria-hidden="true" />
              <span>6-Stage CRM Pipeline</span>
            </div>
            <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5">
              <FileText className="w-4 h-4 text-[#7FA6FF] shrink-0" aria-hidden="true" />
              <span>6 A4 PDF Document Types</span>
            </div>
            <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5">
              <Sparkles className="w-4 h-4 text-[#7FA6FF] shrink-0" aria-hidden="true" />
              <span>8 JA/EN Email Templates</span>
            </div>
            <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5">
              <ShieldCheck className="w-4 h-4 text-[#7FA6FF] shrink-0" aria-hidden="true" />
              <span>Role-Scoped Admin Views</span>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-[11px] font-mono-code text-[#8FA3C4]">
          MIRAI Lab · Tokyo · Frontend Workspace Preview
        </p>
      </section>

      {/* Right Crisp Paper Day Form Panel */}
      <section className="lg:col-span-6 flex items-center justify-center px-6 py-12 sm:px-12">
        <div className="w-full max-w-md space-y-6">
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#0A1530]">
              ログイン
            </h1>
            <p className="text-sm text-[#5B6B86]">
              Sign in to open the MIRAI Lab internal workspace.
            </p>
          </div>

          {user && (
            <Banner tone="info">
              Currently signed in as <strong>{user.name}</strong> ({user.role}).{' '}
              <Link href="/dashboard" className="underline font-semibold">
                Go to dashboard
              </Link>
            </Banner>
          )}

          {error && <Banner tone="danger">{error}</Banner>}

          {resetDone && (
            <Banner tone="success">
              パスワードを更新しました。新しいパスワードでログインしてください。
            </Banner>
          )}

          {step === 'two_factor' ? (
            <form
              onSubmit={handleVerify}
              className="rounded-2xl border border-[#C9D8F5] bg-white p-6 sm:p-7 shadow-[0_12px_36px_-20px_rgba(10,21,48,0.16)] space-y-4"
            >
              <div className="flex items-center gap-2.5 text-[#1F55D6]">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <p className="text-xs font-semibold uppercase tracking-[0.14em]">
                  Two-factor verification
                </p>
              </div>
              <p className="text-sm text-[#5B6B86]">
                Enter the 6-digit code from your authenticator app for <strong>{email}</strong>.
              </p>

              <FormField label="認証コード" htmlFor="login-totp" required>
                <Input
                  id="login-totp"
                  name="code"
                  type="text"
                  required
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                    setError('');
                  }}
                  placeholder="123456"
                  aria-invalid={Boolean(error) || undefined}
                  autoFocus
                />
              </FormField>

              <Button
                type="submit"
                variant="primary"
                loading={pending}
                disabled={code.length !== 6}
                className="w-full h-10 mt-2"
              >
                <span>認証してログイン</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Button>

              <button
                type="button"
                onClick={() => {
                  setStep('credentials');
                  setCode('');
                  setError('');
                }}
                className="w-full text-xs font-medium text-[#5B6B86] hover:text-[#0A1530] transition-colors"
              >
                メールアドレスとパスワードに戻る
              </button>
            </form>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="rounded-2xl border border-[#C9D8F5] bg-white p-6 sm:p-7 shadow-[0_12px_36px_-20px_rgba(10,21,48,0.16)] space-y-4"
            >
              <FormField label="メールアドレス" htmlFor="login-email" required>
                <Input
                  id="login-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="agon@mirai.builders"
                  aria-invalid={Boolean(error) || undefined}
                />
              </FormField>

              <FormField label="パスワード" htmlFor="login-password" required>
                <Input
                  id="login-password"
                  name="password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  aria-invalid={Boolean(error) || undefined}
                />
              </FormField>

              <div className="flex justify-end">
                <Link
                  href="/forgot-password"
                  className="text-xs font-medium text-[#1F55D6] hover:underline"
                >
                  パスワードをお忘れですか？
                </Link>
              </div>

              <Button
                type="submit"
                variant="primary"
                loading={pending}
                className="w-full h-10 mt-2"
              >
                <span>ログイン</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Button>
            </form>
          )}

        </div>
      </section>
    </main>
  );
}

export default function LoginPage() {
  return (
    <AdminStoreProvider>
      <Suspense fallback={<div className="min-h-screen bg-[#030916]" />}>
        <LoginFormContent />
      </Suspense>
    </AdminStoreProvider>
  );
}
