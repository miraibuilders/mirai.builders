'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, ShieldCheck } from 'lucide-react';
import { HorizonSymbol } from '@/components/brand/HorizonMark';
import { Banner, Button, FormField, Input } from '@/components/admin/ui';

export default function ResetPasswordPage() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password !== confirm) {
      setError('新しいパスワードが一致しません。');
      return;
    }
    setPending(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: params.token, newPassword: password }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { message?: string } | null;
        throw new Error(data?.message || `パスワードを更新できませんでした (${res.status})`);
      }
      router.replace('/login?reset=1');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'パスワードを更新できませんでした。');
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
          <h1 className="font-display text-2xl sm:text-3xl font-semibold">新しいパスワード</h1>
          <p className="text-sm text-[#5B6B86]">再設定リンクは30分間有効です。</p>
        </div>

        {error && <Banner tone="danger">{error}</Banner>}

        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-[#C9D8F5] bg-white p-6 sm:p-7 shadow-[0_12px_36px_-20px_rgba(10,21,48,0.16)] space-y-4"
        >
          <FormField label="新しいパスワード" htmlFor="new-password" required>
            <Input
              id="new-password"
              name="newPassword"
              type="password"
              required
              minLength={12}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="12文字以上の強いパスワード"
            />
          </FormField>

          <FormField label="新しいパスワード（確認）" htmlFor="confirm-password" required>
            <Input
              id="confirm-password"
              name="confirmPassword"
              type="password"
              required
              minLength={12}
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="もう一度入力"
            />
          </FormField>

          <Button
            type="submit"
            variant="primary"
            loading={pending}
            disabled={password.length < 12 || password !== confirm}
            className="w-full h-10 mt-2"
          >
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>パスワードを更新</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Button>
        </form>
      </div>
    </main>
  );
}
