import dns from 'node:dns/promises';
import net from 'node:net';

function isPrivateIp(ip: string): boolean {
  if (net.isIP(ip) === 4) {
    const parts = ip.split('.').map(Number);
    const [a,b] = parts;
    if (a === 10) return true;
    if (a === 127) return true;
    if (a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    if (a === 198 && (b === 18 || b === 19)) return true;
    if (a >= 224) return true;
    return false;
  }
  if (net.isIP(ip) === 6) {
    const n = ip.toLowerCase();
    if (n === '::1' || n === '::') return true;
    if (n.startsWith('fc') || n.startsWith('fd')) return true; // fc00::/7
    if (n.startsWith('fe8') || n.startsWith('fe9') || n.startsWith('fea') || n.startsWith('feb')) return true; // fe80::/10
    if (n.startsWith('::ffff:')) return isPrivateIp(n.replace('::ffff:', ''));
    return false;
  }
  return true;
}

export async function assertPublicHostname(hostname: string): Promise<void> {
  const host = hostname.trim().toLowerCase().replace(/\.$/, '');
  if (!host) throw new Error('invalid_host');
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal')) {
    throw new Error('private_host');
  }
  if (net.isIP(host)) {
    if (isPrivateIp(host)) throw new Error('private_ip');
    return;
  }
  const records = await dns.lookup(host, { all: true, verbatim: true });
  if (!records.length) throw new Error('dns_not_found');
  for (const r of records) {
    if (isPrivateIp(r.address)) throw new Error('private_ip');
  }
}
