import { toolsAssertTableViewTableId } from './tools-assert-table-view-table-id.function.js';
import { type ToolsTableViewAccount } from './tools-table-view-account.types.js';
import { toolsTableViewForbidden } from './tools-table-view-errors.function.js';
import { toolsTableViewHasPermission } from './tools-table-view-has-permission.function.js';
import { toolsTableViewReadPermission } from './tools-table-view-read-permission.function.js';

/**
 * Validates the `tableId` and throws a 403 unless the account holds the read permission of the
 * list it names. `iam.sudo` does not exempt: the guard of `@Auth` has no sudo bypass either.
 *
 * @rule BR-TOOLS-TABLE-VIEW-001
 */
export function toolsAssertTableViewReadPermission(
  account: Pick<ToolsTableViewAccount, 'dPermissions'>,
  tableId: string,
): void {
  toolsAssertTableViewTableId(tableId);

  const permission = toolsTableViewReadPermission(tableId);

  if (!toolsTableViewHasPermission(account, permission)) throw toolsTableViewForbidden(permission);
}
