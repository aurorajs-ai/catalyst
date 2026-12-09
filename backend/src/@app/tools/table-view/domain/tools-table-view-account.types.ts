/**
 * The part of the authenticated principal the table views read. Declared here so `tools` imports
 * nothing from `iam`; the framework `AuthenticatedAccount` satisfies it structurally.
 */
export interface ToolsTableViewAccount {
  id: string;
  dPermissions: { all: string[] };
  /** Direct tenants only, never the descendants `dTenants` may add. */
  tenants: { id: string }[];
  dAncestorTenants: string[];
}
