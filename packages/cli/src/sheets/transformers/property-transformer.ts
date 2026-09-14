import type { AuroraProperty, AuroraRelationship, SheetPropertyRow } from '../domain/types.js';

import {
  CHECKMARK,
  parseBooleanValue,
  PROPERTY_HEADERS,
} from '../domain/types.js';

function getValuesField(property: AuroraProperty): string {
  if (property.type === 'enum' && property.enumOptions) {
    return property.enumOptions.join(', ');
  }

  if (
    property.type === 'array' &&
    property.arrayOptions?.type === 'enum' &&
    property.arrayOptions?.enumOptions
  ) {
    return property.arrayOptions.enumOptions.join(', ');
  }

  return '';
}

const RELATIONSHIP_TYPE_MAP: Record<string, string> = {
  'many-to-many': 'N:N',
  'many-to-one': 'N:1',
  'one-to-many': '1:N',
  'one-to-one': '1:1',
};

const RELATIONSHIP_TYPE_REVERSE_MAP: Record<string, string> = {
  '1:1': 'one-to-one',
  '1:N': 'one-to-many',
  'N:1': 'many-to-one',
  'N:N': 'many-to-many',
};

function relationshipTypeToSheet(type?: string): string {
  if (!type) return '';
  return RELATIONSHIP_TYPE_MAP[type] || type;
}

function sheetToRelationshipType(type?: string): string {
  if (!type) return '';
  return RELATIONSHIP_TYPE_REVERSE_MAP[type] || type;
}

function getLengthValue(property: AuroraProperty): string {
  // Precision and scale ARE a length: how many digits the column holds and how
  // many of them are decimals. `values` lists allowed values, which a decimal
  // has none of.
  if (property.type === 'decimal') {
    return formatDecimals(property.decimals);
  }

  // For an array the length belongs to the ELEMENT: the property's own
  // `maxLength` never reaches the column, because `DRIZZLE_COLUMNS.array` builds
  // the inner column with `maxLength: opts.maxLength`. One column, no ambiguity —
  // no array in the repo declares both.
  if (property.type === 'array') {
    return property.arrayOptions?.maxLength?.toString() ?? '';
  }

  if (property.type === 'char' && property.length !== undefined) {
    return property.length.toString();
  }

  if (property.maxLength !== undefined) {
    return property.maxLength.toString();
  }

  return '';
}

/**
 * Normalizes the deprecated `readonly` YAML key to the canonical `readOnly`,
 * in place, on every property — the sheets-sync equivalent of what
 * `schema-loader.ts`'s `validateAndNormalizePropertyFlags` does for
 * `catalyst generate` (add-create-only-property-semantics, design D8). The
 * sheets sync parses YAML directly with `jsYaml.load` and never calls
 * `loadSchema`, so without this normalization it is the one consumer surface
 * where the deprecated spelling silently stops working:
 *
 * - **push** — `propertyToSheetRow` only reads `property.readOnly`, so a
 *   property still declared `readonly: true` renders an EMPTY cell, reporting
 *   a read-only field as writable with no warning;
 * - **pull** — a property spread from a YAML that still carries `readonly`
 *   survives `mergeProperties`'s `{ ...existing }` spread alongside a freshly
 *   written `readOnly`, so the property ends up declaring BOTH spellings —
 *   which the next `catalyst generate` rejects at load time.
 *
 * Fails CLOSED where both spellings are present and disagree (round 4,
 * mirroring the runtime's own `sanitizeRecord`, `sanitize-record.function.ts`
 * "Effective readOnly value"): the STRICTER value wins — `true` if EITHER
 * spelling says `true` — never the canonical spelling unconditionally. That
 * used to let the canonical key win even when it was the more permissive
 * `false`, silently dropping the write guard the author declared under the
 * deprecated spelling. The permissive "canonical wins" shape used to be
 * justified by "the load-time contract gate rejects the combination the
 * next time `catalyst generate` loads the YAML" — that stops being true on
 * the PULL path: `sheet-to-yaml.ts` writes the normalized schema back to the
 * YAML file, so after a pull the deprecated key is already gone from disk
 * and that gate has nothing left to catch.
 *
 * Recurses into a many-to-many property's pivot `aggregateProperties` — a
 * pivot is its own generated module and carries the deprecated spelling the
 * same way a top-level property does (the CLI loader's own
 * `validateAndNormalizePropertyFlags` recurses into pivots for the same
 * reason). Without this recursion, a pivot property still spelled
 * `readonly: true` renders an EMPTY sheet cell on push (a frozen column
 * reported as writable), and on pull `mergePivotsIntoProperties` replaces
 * the pivot object wholesale with sheet-parsed output that never went
 * through this normalization — the flag is gone from the YAML with no
 * error anywhere.
 */
export function normalizeDeprecatedReadonlyKey(
  properties?: AuroraProperty[],
): void {
  if (!Array.isArray(properties)) return;

  for (const property of properties) {
    const raw = property as unknown as Record<string, unknown>;
    if (raw.readonly !== undefined) {
      // Both present and disagreeing: the STRICTER value wins (true if
      // EITHER says true) — see the fail-closed rationale in the function
      // doc above. Only "readonly" present: adopt it as-is.
      property.readOnly =
        raw.readOnly === undefined
          ? (raw.readonly as boolean)
          : raw.readOnly === true || raw.readonly === true;

      delete raw.readonly;
    }

    normalizeDeprecatedReadonlyKey(property.relationship?.pivot?.aggregateProperties);
  }
}

export function propertyToSheetRow(property: AuroraProperty): SheetPropertyRow {
  return {
    'arrayOptions.enumOptions': formatEnumOptions(
      property.arrayOptions?.enumOptions,
    ),
    'arrayOptions.maxLength':
      property.arrayOptions?.maxLength?.toString() || '',
    'arrayOptions.type': property.arrayOptions?.type || '',
    autoIncrement: boolToString(property.autoIncrement),
    createOnly: boolToString(property.createOnly),
    decimals: formatDecimals(property.decimals),
    defaultValue: formatDefaultValue(property.defaultValue),
    description: cleanDescription(property.description),
    enumOptions: formatEnumOptions(property.enumOptions),
    example: formatExample(property.example),
    index: property.index || '',
    indexFields: formatEnumOptions(property.indexFields),
    indexName: property.indexName || '',
    indexUsing: property.indexUsing || '',
    isI18n: boolToString(property.isI18n),
    length: getLengthValue(property),
    // Written too, so a sheet not yet renamed keeps showing the value.
    'maxLength/length': getLengthValue(property),
    name: property.name || '',
    nullable: boolToString(property.nullable),
    primaryKey: boolToString(property.primaryKey),
    // Column header stays `readonly` (the existing sheet contract); the
    // property field is the canonical `readOnly` (add-create-only-property-semantics).
    readonly: boolToString(property.readOnly),
    'rel.aggregateName': property.relationship?.aggregateName || '',
    'rel.avoidConstraint': boolToString(property.relationship?.avoidConstraint),
    'rel.field': property.relationship?.field || '',
    'rel.key': property.relationship?.key || '',
    'rel.modulePath': property.relationship?.modulePath || '',
    'rel.singularName': property.relationship?.singularName || '',
    // `rel.type` IS the renamed `relationship` column: short form (`N:1`).
    'rel.type': relationshipTypeToSheet(property.relationship?.type),
    relationship: relationshipTypeToSheet(property.relationship?.type),
    subtype:
      property.type === 'array' ? property.arrayOptions?.type || '' : '',
    type: property.type || '',
    unsigned: boolToString(property.unsigned),
    values: getValuesField(property),
    'widget.type': property.widget?.type || '',
  };
}

export function sheetRowToProperty(row: SheetPropertyRow): AuroraProperty {
  const property: AuroraProperty = {
    name: row.name,
    type: row.type,
  };

  if (parseBooleanValue(row.primaryKey)) property.primaryKey = true;
  property.nullable = Boolean(parseBooleanValue(row.nullable));

  if (row.index) property.index = row.index;
  if (row.indexUsing) property.indexUsing = row.indexUsing;
  if (row.indexName) property.indexName = row.indexName;
  if (row.indexFields) property.indexFields = parseEnumOptions(row.indexFields);
  if (parseBooleanValue(row.readonly)) property.readOnly = true;
  if (parseBooleanValue(row.createOnly)) property.createOnly = true;
  if (parseBooleanValue(row.unsigned)) property.unsigned = true;

  // `length` is the column; `maxLength/length` is its old name, still read from a
  // sheet the push has not renamed yet.
  // `row.length` is the CELL named `length`, not the length of anything — the
  // rule cannot tell, and `dot-notation` rejects the bracketed form.
  // eslint-disable-next-line unicorn/explicit-length-check
  const lengthValue = row.length || row['maxLength/length'];
  // An array's length column feeds `arrayOptions.maxLength` below, not the
  // property — see `getLengthValue`.
  if (lengthValue && row.type !== 'array') {
    if (row.type === 'char') {
      property.length = Number.parseInt(lengthValue, 10);
    } else if (row.type === 'decimal') {
      property.decimals = parseDecimals(lengthValue);
    } else {
      property.maxLength = Number.parseInt(lengthValue, 10);
    }
  }

  if (row.type === 'enum' && row.values) {
    property.enumOptions = parseEnumOptions(row.values);
  } else if (row.enumOptions) {
    property.enumOptions = parseEnumOptions(row.enumOptions);
  }

  if (!property.decimals) {
    if (row.type === 'decimal' && row.values) {
      property.decimals = parseDecimals(row.values);
    } else if (row.decimals) {
      property.decimals = parseDecimals(row.decimals);
    }
  }

  if (row.defaultValue) {
    const parsedDefault = parseDefaultValue(row.defaultValue);
    property.defaultValue = row.type === 'array' && !Array.isArray(parsedDefault) ? [parsedDefault] : parsedDefault;
  }

  // Only the type: the widget's layout keys have no column, and `mergeProperties`
  // folds this into the widget the YAML already carries.
  if (row['widget.type']) property.widget = { type: row['widget.type'] };

  if (parseBooleanValue(row.autoIncrement)) property.autoIncrement = true;
  if (parseBooleanValue(row.isI18n)) property.isI18n = true;
  if (row.example) property.example = parseExample(row.example);
  if (row.description) property.description = row.description;

  const arrayType = row.subtype || row['arrayOptions.type'];
  if (row.type === 'array' && arrayType) {
    property.arrayOptions = {
      type: arrayType,
    };
    const elementLength = lengthValue || row['arrayOptions.maxLength'];
    if (elementLength) {
      property.arrayOptions.maxLength = Number.parseInt(elementLength, 10);
    }

    if (arrayType === 'enum' && row.values) {
      property.arrayOptions.enumOptions = parseEnumOptions(row.values);
    } else if (row['arrayOptions.enumOptions']) {
      property.arrayOptions.enumOptions = parseEnumOptions(
        row['arrayOptions.enumOptions'],
      );
    }
  }

  // Either column, either form: `sheetToRelationshipType` maps `N:1` and passes
  // an already-long `many-to-one` straight through, so a sheet mid-migration and
  // a renamed one both read correctly.
  const relType = sheetToRelationshipType(
    row.relationship || row['rel.type'],
  );
  if (relType) {
    property.relationship = {
      aggregateName: row['rel.aggregateName'],
      modulePath: row['rel.modulePath'],
      type: relType as AuroraRelationship['type'],
    };
    if (row['rel.singularName'])
      property.relationship.singularName = row['rel.singularName'];
    if (row['rel.key']) property.relationship.key = row['rel.key'];
    if (row['rel.field']) property.relationship.field = row['rel.field'];
    if (parseBooleanValue(row['rel.avoidConstraint']))
      property.relationship.avoidConstraint = true;
  }

  return property;
}

export function propertiesToSheetValues(
  properties: AuroraProperty[],
): string[][] {
  const rows: string[][] = [PROPERTY_HEADERS as string[]];

  for (const prop of properties) {
    const row = propertyToSheetRow(prop);
    const values = PROPERTY_HEADERS.map((header) => row[header] || '');
    rows.push(values);
  }

  return rows;
}

export function sheetValuesToProperties(values: string[][]): AuroraProperty[] {
  if (values.length < 2) return [];

  const headers = values[0] as (keyof SheetPropertyRow)[];
  const properties: AuroraProperty[] = [];

  for (let i = 1; i < values.length; i++) {
    const rowValues = values[i];
    if (!rowValues || !rowValues[0]) continue;

    const row: Partial<SheetPropertyRow> = {};
    for (const [j, header] of headers.entries()) {
      row[header] = rowValues[j] || '';
    }

    properties.push(sheetRowToProperty(row as SheetPropertyRow));
  }

  return properties;
}

function boolToString(value?: boolean): string {
  if (value === true) return CHECKMARK;
  return '';
}

function formatDecimals(decimals?: [number, number]): string {
  if (!decimals || !Array.isArray(decimals)) return '';
  return `${decimals[0]},${decimals[1]}`;
}

function parseDecimals(value: string): [number, number] {
  const parts = value.split(',').map((s) => Number.parseInt(s.trim(), 10));
  return [parts[0], parts[1]];
}

function formatEnumOptions(options?: string[]): string {
  if (!options || !Array.isArray(options)) return '';
  return options.join(',');
}

function parseEnumOptions(value: string): string[] {
  if (!value) return [];
  return value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function formatDefaultValue(value?: unknown): string {
  if (value === undefined || value === null) return '';
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  return String(value);
}

function parseDefaultValue(value: string): unknown {
  if (value === 'true') return true;
  if (value === 'false') return false;
  if (value === 'null') return null;
  const num = Number(value);
  if (!Number.isNaN(num) && value.trim() !== '') return num;
  return value;
}

function formatExample(value?: unknown): string {
  if (value === undefined || value === null) return '';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

function parseExample(value: string): unknown {
  if (!value) return undefined;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

function cleanDescription(desc?: string): string {
  if (!desc) return '';
  return desc
    .split('\n')
    .map((line) => line.trim())
    .join('\n')
    .trim();
}
