/**
 * Value objects shared by the deploy module's ports and adapters.
 */

/** Database engine the Coolify provider provisions. */
export type DatabaseType = 'postgresql';

/** DNS record variant supported by the DNS adapter. */
export type DnsRecordType = 'A' | 'CNAME';

/** Outcome of an idempotent DNS upsert. Reveals whether anything actually changed. */
export interface DnsRecordResult {
  action: 'created' | 'unchanged' | 'updated';
  domain: string;
  recordType: DnsRecordType;
  value: string;
}

/** IONOS API credentials (DNS provider). */
export interface IonosCredentials {
  apiKey: string;
}
