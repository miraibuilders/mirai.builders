import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';

export type Role = 'admin' | 'editor' | 'viewer';

export interface SessionUser {
  id: string;
  email: string;
  role: Role;
}

export async function getSessionUser(req: Request): Promise<SessionUser | null> {
  const session = await auth.api.getSession({ headers: req.headers });
  const user = session?.user as
    | { id?: string; email?: string; role?: string }
    | undefined;
  if (!user?.id || !user.email) return null;
  const role = (user.role || 'viewer') as Role;
  return { id: user.id, email: user.email, role };
}

type GuardResult =
  | { ok: true; user: SessionUser }
  | { ok: false; response: NextResponse };

export async function requireRole(req: Request, roles: Role[]): Promise<GuardResult> {
  const user = await getSessionUser(req);
  if (!user) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
    };
  }
  if (!roles.includes(user.role)) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Forbidden' }, { status: 403 }),
    };
  }
  return { ok: true, user };
}

export function requireAdmin(req: Request): Promise<GuardResult> {
  return requireRole(req, ['admin']);
}

export function requireStaff(req: Request): Promise<GuardResult> {
  return requireRole(req, ['admin', 'editor']);
}
