'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';

type RedeemState =
  | { status: 'idle' }
  | { status: 'pending' }
  | { status: 'authorized'; email: string; delivered: boolean; deliveryError?: string }
  | { status: 'error'; message: string };

export function AdminAccessRedeem({
  token,
  email,
  role,
  expiresAt,
}: {
  token: string;
  email: string;
  role: string;
  expiresAt: string;
}) {
  const [state, setState] = useState<RedeemState>({ status: 'idle' });

  const activate = async () => {
    setState({ status: 'pending' });
    try {
      const res = await fetch('/api/admin/access/redeem', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setState({
          status: 'error',
          message: data?.error || 'This access link could not be activated.',
        });
        return;
      }
      setState({
        status: 'authorized',
        email: data.email,
        delivered: Boolean(data.delivery?.delivered),
        deliveryError: data.delivery?.error,
      });
    } catch {
      setState({
        status: 'error',
        message: 'Network error. Check your connection and try again.',
      });
    }
  };

  if (state.status === 'authorized') {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-white p-6 sm:p-8 shadow-[0_20px_60px_-30px_rgba(10,21,48,0.25)]">
        <div className="flex items-center gap-2.5 text-emerald-700">
          <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
          <p className="text-xs font-semibold uppercase tracking-[0.16em]">Access authorized</p>
        </div>
        <h2 className="mt-3 font-display text-2xl font-semibold text-[#0A1530]">
          Login credentials sent
        </h2>
        <p className="mt-2 text-sm text-[#4C5E7D]">
          {state.delivered
            ? `We emailed the login email and temporary password to ${state.email}.`
            : `Access for this network is active, but the credentials email was not delivered. Ask the workspace owner to issue a new link.`}
        </p>
        {state.deliveryError && (
          <p className="mt-2 text-sm text-rose-700">{state.deliveryError}</p>
        )}
        <p className="mt-4 text-sm text-[#4C5E7D]">
          Sign in with the emailed credentials. You will be required to register an authenticator app before using the workspace.
        </p>
        <Link
          href="/login"
          className="mt-6 inline-flex items-center justify-center rounded-lg bg-[#2A6BFF] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1F55D6] transition-colors"
        >
          Go to login
        </Link>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[#C9D8F5] bg-white p-6 sm:p-8 shadow-[0_20px_60px_-30px_rgba(10,21,48,0.25)]">
      <div className="flex items-center gap-2.5 text-[#1F55D6]">
        <ShieldCheck className="w-5 h-5" aria-hidden="true" />
        <p className="text-xs font-semibold uppercase tracking-[0.16em]">MIRAI Lab access</p>
      </div>
      <h2 className="mt-3 font-display text-2xl font-semibold text-[#0A1530]">
        Authorize this device
      </h2>
      <p className="mt-2 text-sm text-[#4C5E7D]">
        This single-use link was issued to <strong>{email}</strong> for the <strong>{role}</strong> role.
        Confirm below to allow this public IP address and email the login credentials to {email}.
      </p>
      <dl className="mt-5 grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
        <div className="rounded-xl border border-[#E5EEFB] bg-[#F7FAFF] px-4 py-3">
          <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5B6B86]">Role</dt>
          <dd className="mt-1 font-semibold text-[#0A1530]">{role}</dd>
        </div>
        <div className="rounded-xl border border-[#E5EEFB] bg-[#F7FAFF] px-4 py-3">
          <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5B6B86]">Expires</dt>
          <dd className="mt-1 font-semibold text-[#0A1530]">{expiresAt}</dd>
        </div>
      </dl>

      {state.status === 'error' && (
        <p role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {state.message}
        </p>
      )}

      <button
        type="button"
        onClick={activate}
        disabled={state.status === 'pending'}
        className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#2A6BFF] px-5 py-3.5 text-sm font-semibold text-white hover:bg-[#1F55D6] disabled:opacity-60 disabled:cursor-wait transition-colors"
      >
        {state.status === 'pending' ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            Authorizing this device…
          </>
        ) : (
          'Authorize this device and email credentials'
        )}
      </button>
      <p className="mt-3 text-xs text-[#6E84A8]">
        Email link scanners should not activate this. Only confirm from the device you want to authorize.
      </p>
    </div>
  );
}
