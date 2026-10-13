import dns from 'node:dns/promises';

interface MxRecord {
  exchange: string;
  priority: number;
}

/** The subset of `node:dns/promises` the check needs, injectable so tests need no network. */
export interface DnsLookup {
  resolve4(domain: string): Promise<string[]>;
  resolve6(domain: string): Promise<string[]>;
  resolveMx(domain: string): Promise<MxRecord[]>;
}

/** A failed lookup (NXDOMAIN, no data) means the domain has no such record. */
async function recordsOf<T>(lookup: () => Promise<T[]>): Promise<T[]> {
  try {
    return await lookup();
  } catch {
    return [];
  }
}

/** RFC 7505: `0 .` declares that the domain accepts no mail. */
function isNullMx(record: MxRecord): boolean {
  return record.priority === 0 && (record.exchange === '' || record.exchange === '.');
}

/**
 * Coolify's seeder validates the admin email with a DNS check, and its installer
 * exits 0 when it rejects the email. This reproduces the check where the mistake
 * is made: MX, then A, then AAAA; a null MX counts as no mail domain.
 */
export async function assertAdminEmailDomain(
  email: string,
  lookup: DnsLookup = dns,
): Promise<void> {
  const domain = email.slice(email.lastIndexOf('@') + 1);

  const mx = await recordsOf(() => lookup.resolveMx(domain));
  const hasMailRecords =
    mx.length > 0
      ? mx.some((record) => !isNullMx(record))
      : (await recordsOf(() => lookup.resolve4(domain))).length > 0 ||
        (await recordsOf(() => lookup.resolve6(domain))).length > 0;

  if (!hasMailRecords) {
    throw new Error(
      `deployment.coolify.admin.email "${email}" is not valid for Coolify: the domain "${domain}" has no MX, A or AAAA record, or publishes a null MX. Coolify requires an email domain with DNS records.`,
    );
  }
}
