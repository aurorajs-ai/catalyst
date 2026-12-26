/**
 * Reads the `AUDITING_HTTP_COMMUNICATION_ENABLED` switch (D10): absent or `'true'` enables
 * recording, `'false'` disables it, anything else fails the boot so a typo never changes the log
 * silently.
 *
 * @rule BR-AUDITING-HTTP-COMMUNICATION-005
 */
export function parseAuditingHttpCommunicationEnabled(value: string | undefined): boolean {
  if (value === undefined || value === 'true') return true;
  if (value === 'false') return false;

  throw new Error(`AUDITING_HTTP_COMMUNICATION_ENABLED must be 'true' or 'false', got '${value}'`);
}
