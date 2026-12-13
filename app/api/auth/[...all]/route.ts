export const runtime = 'nodejs';
import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';

export const GET = (req: Request) => {
  // Better Auth Next.js handler
  return auth.handler(req as any);
};

export const POST = (req: Request) => {
  return auth.handler(req as any);
};

export const PUT = (req: Request) => {
  return auth.handler(req as any);
};

export const PATCH = (req: Request) => {
  return auth.handler(req as any);
};

export const DELETE = (req: Request) => {
  return auth.handler(req as any);
};
