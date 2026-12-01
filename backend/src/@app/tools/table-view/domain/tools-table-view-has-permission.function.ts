import { type ToolsTableViewAccount } from './tools-table-view-account.types.js';

export function toolsTableViewHasPermission(
  account: Pick<ToolsTableViewAccount, 'dPermissions'>,
  permission: string,
): boolean {
  return (
    (account.dPermissions as { all?: string[] } | undefined)?.all?.includes(permission) ?? false
  );
}
