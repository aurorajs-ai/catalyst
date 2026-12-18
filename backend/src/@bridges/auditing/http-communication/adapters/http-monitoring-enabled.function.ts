/**
 * Reads the `HTTP_MONITORING_ENABLED` switch (D10): absent or `'true'` enables recording, `'false'`
 * disables it, anything else fails the boot so a typo never changes the log silently.
 */
export function parseHttpMonitoringEnabled(value: string | undefined): boolean {
  if (value === undefined || value === 'true') return true;
  if (value === 'false') return false;

  throw new Error(`HTTP_MONITORING_ENABLED must be 'true' or 'false', got '${value}'`);
}
