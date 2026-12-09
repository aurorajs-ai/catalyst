import { toolsTableViewInvalidTableId } from './tools-table-view-errors.function.js';

const TABLE_ID_PATTERN =
  /^[a-z][A-Za-z0-9]*\.[a-z][A-Za-z0-9]*\.[a-z][A-Za-z0-9]*(\.[A-Za-z0-9_-]+)?$/;
const TABLE_ID_MAX_LENGTH = 255;

/** Throws a 400 unless the value is `<bc>.<module>.<variant>[.<dataKey>]`, at most 255 characters. */
export function toolsAssertTableViewTableId(tableId: string): void {
  if (
    typeof tableId !== 'string' ||
    tableId.length > TABLE_ID_MAX_LENGTH ||
    !TABLE_ID_PATTERN.test(tableId)
  ) {
    throw toolsTableViewInvalidTableId();
  }
}
