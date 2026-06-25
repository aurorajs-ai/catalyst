/**
 * Naming helpers for Hub per-app IAM permissions.
 *
 * The canonical permission name format is `hub.app.<code>.access`.
 * Defined ONCE here; consumed by:
 *   - HubCreateAppHandler (collision guard + write 6)
 *   - HubDeleteAppByIdHandler (permission removal)
 *   - HubGetAppsHandler (launchpad filter)
 *   - HubPerAppPermissionSeeder (boot reconciliation)
 */

/**
 * Returns the canonical IAM permission name for a given Hub app code.
 * Example: `hubAppAccessPermissionName('facturacion')` → `'hub.app.facturacion.access'`
 */
export function hubAppAccessPermissionName(code: string): string {
  return `hub.app.${code}.access`;
}
