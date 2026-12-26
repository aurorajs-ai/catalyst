/**
 * Reads the `AUDITING_DATA_CHANGE_ENABLED` switch (D15): absent or `'true'` enables auditing,
 * `'false'` disables it, anything else fails the boot so a typo never changes the audit trail
 * silently.
 *
 * @rule BR-AUDITING-DATA-CHANGE-005
 */
export function parseAuditingDataChangeEnabled(value: string | undefined): boolean {
  if (value === undefined || value === 'true') return true;
  if (value === 'false') return false;

  throw new Error(`AUDITING_DATA_CHANGE_ENABLED must be 'true' or 'false', got '${value}'`);
}
