/**
 * Default-value helpers for the `pickModel` call emitted in generated
 * frontend form components.
 *
 * Kept as a standalone concern so the upcoming signalforms migration can
 * evolve initial-value semantics without touching validator generation.
 * The function name `getPickModelDefault` marks the migration boundary —
 * do NOT rename it without updating the call site in the detail component
 * template and coordinating the signalforms cutover.
 */

import type { Property } from './model.js';

/**
 * Initial value literal used for `property` inside the `pickModel({...})`
 * call emitted by the generated detail component.
 *
 * The returned string is emitted as code (e.g. `"''"`, `'false'`, `'null'`),
 * not the value itself. The switch lists every type the generator has
 * reasoned about explicitly; unknown/unhandled types fall through to `'null'`.
 */
export function getPickModelDefault(property: Property): string {
  switch (property.type) {
    case 'char':
    case 'password':
    case 'text':
    case 'varchar': {
      return "''";
    }
    case 'id': {
      return 'null';
    }
    case 'boolean': {
      return 'false';
    }
    case 'array': {
      return '[]';
    }
    case 'bigint':
    case 'date':
    case 'decimal':
    case 'enum':
    case 'float':
    case 'int':
    case 'smallint':
    case 'timestamp': {
      return 'null';
    }
    default: {
      return 'null';
    }
  }
}
