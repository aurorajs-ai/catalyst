/**
 * Read permission of the list a `tableId` names: its first two segments, `<bc>.<module>`, plus
 * `.get`. Assumes a `tableId` already validated by `toolsAssertTableViewTableId`.
 *
 * @rule BR-TOOLS-TABLE-VIEW-001
 */
export function toolsTableViewReadPermission(tableId: string): string {
  const [boundedContext, module] = tableId.split('.');

  return `${boundedContext}.${module}.get`;
}
