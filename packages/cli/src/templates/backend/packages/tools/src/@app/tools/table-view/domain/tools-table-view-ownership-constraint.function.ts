import { QueryStatement } from '@aurorajs.dev/core-back';
import { type ToolsTableViewAccount } from './tools-table-view-account.types.js';
import { toolsTableViewHasPermission } from './tools-table-view-has-permission.function.js';
import { TOOLS_TABLE_VIEW_SUDO_PERMISSION } from './tools-table-view-permissions.constant.js';

/**
 * Repository constraint that decides which views the caller may edit or delete: its own, plus for
 * `iam.sudo` every shared one (ownerless included), never the personal views of others. A row
 * outside it is a plain not-found, so a foreign personal view never leaks.
 *
 * @rule BR-TOOLS-TABLE-VIEW-003
 */
export function toolsTableViewOwnershipConstraint(
  account: Pick<ToolsTableViewAccount, 'id' | 'dPermissions'>,
): QueryStatement {
  const own = { ownerAccountId: { eq: account.id } };

  if (!toolsTableViewHasPermission(account, TOOLS_TABLE_VIEW_SUDO_PERMISSION)) {
    return { where: own };
  }

  return { where: { or: [own, { isShared: { eq: true } }] } };
}
