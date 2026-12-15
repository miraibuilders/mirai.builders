import { isIP } from 'node:net';
import { and, eq, gt, isNull, or } from 'drizzle-orm';
import { db } from '@/db';
import { lbAdminIpAllowlist } from '@/db/schema/leadbot';

type HeaderReader = { get(name: string): string | null };

export function normalizeIp(value: string | null | undefined): string | null {
  if (!value) return null;
  let ip = value.trim();
  if (!ip) return null;

  if (ip.startsWith('[')) {
    const end = ip.indexOf(']');
    if (end > 0) ip = ip.slice(1, end);
  }

  const zoneIndex = ip.indexOf('%');
  if (zoneIndex >= 0) ip = ip.slice(0, zoneIndex);

  if (ip.toLowerCase().startsWith('::ffff:')) {
    const mapped = ip.slice(7);
    if (isIP(mapped) === 4) ip = mapped;
  }

  return isIP(ip) ? ip : null;
}

export function getRequestIp(headers: HeaderReader): string | null {
  const candidates = [
    headers.get('cf-connecting-ip'),
    headers.get('x-vercel-forwarded-for'),
    headers.get('x-forwarded-for')?.split(',')[0],
    headers.get('x-real-ip'),
    headers.get('forwarded')?.match(/for="?\[?([^;",\]]+)/i)?.[1],
  ];

  for (const candidate of candidates) {
    const ip = normalizeIp(candidate);
    if (ip) return ip;
  }
  return null;
}

export function getEnvAllowedIps(): string[] {
  return (process.env.ADMIN_ALLOWED_IPS || '')
    .split(',')
    .map((value) => normalizeIp(value))
    .filter((value): value is string => Boolean(value));
}

export async function isAdminIpAllowed(ip: string | null): Promise<boolean> {
  if (!ip) return false;
  if (getEnvAllowedIps().includes(ip)) return true;

  try {
    const [entry] = await db
      .select({ id: lbAdminIpAllowlist.id })
      .from(lbAdminIpAllowlist)
      .where(
        and(
          eq(lbAdminIpAllowlist.ipAddress, ip),
          eq(lbAdminIpAllowlist.active, true),
          or(
            isNull(lbAdminIpAllowlist.expiresAt),
            gt(lbAdminIpAllowlist.expiresAt, new Date())
          )
        )
      )
      .limit(1);
    return Boolean(entry);
  } catch (error) {
    console.error('[admin-ip] allowlist lookup failed', error);
    return false;
  }
}

export function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return email;
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}${'*'.repeat(Math.max(1, local.length - visible.length))}@${domain}`;
}
