'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Mail } from 'lucide-react';
import { HorizonSymbol } from '@/components/brand/HorizonMark';
import { Banner, Button, FormField, Input } from '@/components/admin/ui';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setPending(true);
    try {
      const res = await fetch('/api/auth/request-password-reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          redirectTo: `${window.location.origin}/reset-password`,
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { message?: string } | null;
        throw new Error(data?.message || `Reset request failed (${res.status})`);
      }
      setSent(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'リセットメールを送信できませんでした。');
    } finally {
      setPending(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#F5F8FD] text-[#0A1530] flex items-center justify-center px-5 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="flex items-center justify-between">
          <Link href="/" className="inline-flex items-center">
            <HorizonSymbol className="h-7" surface="light" />
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs text-[#5B6B86] hover:text-[#0A1530] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>ログインに戻る</span>
          </Link>
        </div>

        <div className="space-y-1.5">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold">パスワード再設定</h1>
          <p className="text-sm text-[#5B6B86]">
            登録済みのメールアドレス宛に、30分間有効な再設定リンクを送信します。
          </p>
        </div>

        {error && <Banner tone="danger">{error}</Banner>}

        {sent ? (
          <div className="rounded-2xl border border-[#C9D8F5] bg-white p-6 shadow-[0_12px_36px_-20px_rgba(10,21,48,0.16)] space-y-4">
            <Banner tone="success">
              アカウントが存在する場合、再設定リンクを送信しました。メールをご確認ください。
            </Banner>
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1F55D6] hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              ログイン画面へ戻る
            </Link>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-[#C9D8F5] bg-white p-6 sm:p-7 shadow-[0_12px_36px_-20px_rgba(10,21,48,0.16)] space-y-4"
          >
            <FormField label="メールアドレス" htmlFor="reset-email" required>
              <Input
                id="reset-email"
                name="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="agon@mirai.builders"
              />
            </FormField>

            <Button
              type="submit"
              variant="primary"
              loading={pending}
              disabled={!email}
              className="w-full h-10 mt-2"
            >
              <Mail className="w-4 h-4" aria-hidden="true" />
              <span>再設定メールを送信</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Button>
          </form>
        )}
      </div>
    </main>
  );
}
