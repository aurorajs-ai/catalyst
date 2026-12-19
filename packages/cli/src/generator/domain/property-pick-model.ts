/**
 * Default-value helpers for the `pickModel` call emitted in generated frontend form components.
 * Kept standalone so the upcoming signalforms migration can evolve initial-value semantics
 * without touching validator generation. Renaming `getPickModelDefault` requires updating the
 * call site in the detail component template (signalforms cutover boundary).
 */

import type { Property } from './model.ts';

/**
 * Initial value literal for `property` inside the emitted `pickModel({...})` call.
 * Returned as a code string (e.g. `"''"`, `'false'`, `'null'`), not the value itself.
 */
export function getPickModelDefault(property: Property): string {
  // Many-to-many relationship — FormControl carries `string[]` of FK ids.
  if (property.relationship?.type === 'many-to-many') {
    return '[]';
  }

  switch (property.type) {
    case 'array': {
      return '[]';
    }

    case 'bigint':
    case 'decimal':
    case 'float':
    case 'int':
    case 'smallint': {
      return typeof property.defaultValue === 'number'
        ? String(property.defaultValue)
        : 'null';
    }

    case 'boolean': {
      return property.defaultValue === true ? 'true' : 'false';
    }

    case 'char':
    case 'encrypted':
    case 'password':
    case 'secret':
    case 'text':
    case 'varchar': {
      return "''";
    }

    case 'date':
    case 'dateTime':
    case 'enum':
    case 'timestamp': {
      return 'null';
    }

    case 'id': {
      return 'null';
    }

    default: {
      return 'null';
    }
  }
}

/**
 * TypeScript type for `property` inside the Signal Forms model signal
 * (`signal<{ ... }>(...)`). The companion of {@link getPickModelDefault} — the
 * type MUST accept that default. String-backed fields are `string` (default
 * `''`, coalesced from null on reset); numeric/date/enum/id fields are
 * `<t> | null` (default `null`); collection/m2m fields are `string[]`.
 *
 * Kept narrow on purpose: `minLength`/`maxLength` rules require a
 * length-bearing path (`string`/array), so string fields must not widen to
 * `string | null`.
 */
export function getControlValueType(property: Property): string {
  if (property.relationship?.type === 'many-to-many') {
    return 'string[]';
  }

  switch (property.type) {
    case 'array': {
      return 'string[]';
    }

    case 'bigint':
    case 'decimal':
    case 'float':
    case 'int':
    case 'smallint': {
      return 'number | null';
    }

    case 'boolean': {
      return 'boolean';
    }

    case 'char':
    case 'encrypted':
    case 'password':
    case 'secret':
    case 'text':
    case 'varchar': {
      return 'string';
    }

    case 'timestamp': {
      return 'number | null';
    }

    default: {
      // date, dateTime, enum, id, and any future scalar: nullable string.
      return 'string | null';
    }
  }
}
