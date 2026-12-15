/**
 * Reads the `AUDITING_ENABLED` switch (D15): absent or `'true'` enables auditing, `'false'` disables
 * it, anything else fails the boot so a typo never changes the audit trail silently.
 */
export function parseAuditingEnabled(value: string | undefined): boolean {
  if (value === undefined || value === 'true') return true;
  if (value === 'false') return false;

  throw new Error(`AUDITING_ENABLED must be 'true' or 'false', got '${value}'`);
}
