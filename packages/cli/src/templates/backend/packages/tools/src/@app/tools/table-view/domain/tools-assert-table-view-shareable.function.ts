import { type ToolsTableViewAccount } from './tools-table-view-account.types.js';
import {
  toolsTableViewForbidden,
  toolsTableViewShareTenantInvalid,
} from './tools-table-view-errors.function.js';
import { toolsTableViewHasPermission } from './tools-table-view-has-permission.function.js';
import { TOOLS_TABLE_VIEW_SHARE_PERMISSION } from './tools-table-view-permissions.constant.js';

/**
 * Throws unless the account may share a view in `tenantId`: a 403 without the global share
 * permission, a 400 when the tenant is missing or not one of the account's DIRECT tenants. The
 * server never picks a tenant for the owner, and ancestors or descendants are never valid.
 *
 * @rule BR-TOOLS-TABLE-VIEW-002
 */
export function toolsAssertTableViewShareable(
  account: Pick<ToolsTableViewAccount, 'dPermissions' | 'tenants'>,
  tenantId: string | null | undefined,
): void {
  if (!toolsTableViewHasPermission(account, TOOLS_TABLE_VIEW_SHARE_PERMISSION)) {
    throw toolsTableViewForbidden(TOOLS_TABLE_VIEW_SHARE_PERMISSION);
  }

  if (!tenantId || !account.tenants.some((tenant) => tenant.id === tenantId)) {
    throw toolsTableViewShareTenantInvalid();
  }
}
