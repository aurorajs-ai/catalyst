import { toolsTableViewInvalidName } from './tools-table-view-errors.function.js';

const NAME_MAX_LENGTH = 128;

/** Throws a 400 unless the name has 1 to 128 characters and is not blank. */
export function toolsAssertTableViewName(name: unknown): void {
  if (typeof name !== 'string' || name.trim().length === 0 || name.length > NAME_MAX_LENGTH) {
    throw toolsTableViewInvalidName();
  }
}
