import { toolsTableViewInvalidState } from './tools-table-view-errors.function.js';

const FILTER_MAX_LENGTH = 2000;
const SORT_MAX_LENGTH = 255;
const STATE_MAX_BYTES = 16 * 1024;
const STATE_KEYS = ['filter', 'sort', 'columns'];
const COLUMNS_KEYS = ['columnPinning', 'columnVisibility', 'columnOrder'];
const PINNING_SIDES = ['left', 'right'];

type Row = Record<string, unknown>;

function isRow(value: unknown): value is Row {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStringList(value: unknown): boolean {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function assertKnownKeys(row: Row, allowed: string[], where: string): void {
  const unknown = Object.keys(row).find((key) => !allowed.includes(key));

  if (unknown !== undefined) throw toolsTableViewInvalidState(`${where} key "${unknown}"`);
}

function assertColumns(columns: unknown): void {
  if (!isRow(columns)) throw toolsTableViewInvalidState('columns must be an object');

  assertKnownKeys(columns, COLUMNS_KEYS, 'columns');

  const { columnPinning, columnVisibility, columnOrder } = columns;

  if (columnOrder !== undefined && !isStringList(columnOrder)) {
    throw toolsTableViewInvalidState('columnOrder must be a list of strings');
  }

  if (
    columnVisibility !== undefined &&
    (!isRow(columnVisibility) ||
      !Object.values(columnVisibility).every((value) => typeof value === 'boolean'))
  ) {
    throw toolsTableViewInvalidState('columnVisibility must map column ids to booleans');
  }

  if (columnPinning !== undefined) {
    if (!isRow(columnPinning)) throw toolsTableViewInvalidState('columnPinning must be an object');

    assertKnownKeys(columnPinning, PINNING_SIDES, 'columnPinning');

    if (!Object.values(columnPinning).every(isStringList)) {
      throw toolsTableViewInvalidState('columnPinning sides must be lists of strings');
    }
  }
}

/**
 * Throws a 400 unless the state is the URL form of a list's working state that a view may keep:
 * only `filter`, `sort` and `columns`, never search, page or size. It checks shape and length,
 * not column names: the backend does not know the list's columns.
 */
export function toolsAssertTableViewState(state: unknown): void {
  if (!isRow(state)) throw toolsTableViewInvalidState('the state must be an object');

  assertKnownKeys(state, STATE_KEYS, 'state');

  const { filter, sort, columns } = state;

  if (filter !== undefined && (typeof filter !== 'string' || filter.length > FILTER_MAX_LENGTH)) {
    throw toolsTableViewInvalidState(`filter must be a string of at most ${FILTER_MAX_LENGTH}`);
  }

  if (sort !== undefined && (typeof sort !== 'string' || sort.length > SORT_MAX_LENGTH)) {
    throw toolsTableViewInvalidState(`sort must be a string of at most ${SORT_MAX_LENGTH}`);
  }

  if (columns !== undefined) assertColumns(columns);

  if (Buffer.byteLength(JSON.stringify(state)) > STATE_MAX_BYTES) {
    throw toolsTableViewInvalidState(`the state is larger than ${STATE_MAX_BYTES} bytes`);
  }
}
