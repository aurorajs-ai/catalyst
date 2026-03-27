import type { AuroraProperty, AuroraRelationship, SheetPropertyRow } from '../domain/types.js';

import {
  CHECKMARK,
  parseBooleanValue,
  PROPERTY_HEADERS,
} from '../domain/types.js';

/**
 * Get the value for the "values" column based on property type
 */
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

  if (property.type === 'decimal' && property.decimals) {
    return property.decimals.join(', ');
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

/**
 * Extract module name from modulePath (e.g., "business-partner-portal/business-partner" -> "business-partner")
 */
function getModuleNameFromPath(modulePath?: string): string {
  if (!modulePath) return '';
  const parts = modulePath.split('/');
  return parts.at(-1) || '';
}

/**
 * Get the value for the "maxLength/length" column based on property type
 */
function getLengthValue(property: AuroraProperty): string {
  if (property.type === 'char' && property.length !== undefined) {
    return property.length.toString();
  }

  if (property.maxLength !== undefined) {
    return property.maxLength.toString();
  }

  return '';
}

/**
 * Converts a YAML property to a Sheet row
 */
export function propertyToSheetRow(property: AuroraProperty): SheetPropertyRow {
  return {
    'arrayOptions.enumOptions': formatEnumOptions(
      property.arrayOptions?.enumOptions,
    ),
    'arrayOptions.maxLength':
      property.arrayOptions?.maxLength?.toString() || '',
    'arrayOptions.type': property.arrayOptions?.type || '',
    autoIncrement: boolToString(property.autoIncrement),
    decimals: formatDecimals(property.decimals),
    defaultValue: formatDefaultValue(property.defaultValue),
    description: cleanDescription(property.description),
    enumOptions: formatEnumOptions(property.enumOptions),
    example: formatExample(property.example),
    index: property.index || '',
    indexUsing: property.indexUsing || '',
    isI18n: boolToString(property.isI18n),
    master: getModuleNameFromPath(property.relationship?.modulePath),
    'maxLength/length': getLengthValue(property),
    name: property.name || '',
    nullable: boolToString(property.nullable),
    primaryKey: boolToString(property.primaryKey),
    'rel.aggregateName': property.relationship?.aggregateName || '',
    'rel.avoidConstraint': boolToString(property.relationship?.avoidConstraint),
    'rel.field': property.relationship?.field || '',
    'rel.key': property.relationship?.key || '',
    'rel.modulePath': property.relationship?.modulePath || '',
    'rel.singularName': property.relationship?.singularName || '',
    'rel.type': property.relationship?.type || '',
    relationship: relationshipTypeToSheet(property.relationship?.type),
    subtype:
      property.type === 'array' ? property.arrayOptions?.type || '' : '',
    type: property.type || '',
    values: getValuesField(property),
  };
}

/**
 * Converts a Sheet row back to a YAML property
 */
export function sheetRowToProperty(row: SheetPropertyRow): AuroraProperty {
  const property: AuroraProperty = {
    name: row.name,
    type: row.type,
  };

  if (parseBooleanValue(row.primaryKey)) property.primaryKey = true;
  property.nullable = Boolean(parseBooleanValue(row.nullable));

  if (row.index) property.index = row.index;
  if (row.indexUsing) property.indexUsing = row.indexUsing;

  // Handle maxLength/length column based on type
  const lengthValue = row['maxLength/length'];
  if (lengthValue) {
    if (row.type === 'char') {
      property.length = Number.parseInt(lengthValue, 10);
    } else {
      property.maxLength = Number.parseInt(lengthValue, 10);
    }
  }

  // Handle values column based on type
  if (row.type === 'enum' && row.values) {
    property.enumOptions = parseEnumOptions(row.values);
  } else if (row.enumOptions) {
    property.enumOptions = parseEnumOptions(row.enumOptions);
  }

  if (row.type === 'decimal' && row.values) {
    property.decimals = parseDecimals(row.values);
  } else if (row.decimals) {
    property.decimals = parseDecimals(row.decimals);
  }

  if (row.defaultValue) {
    const parsedDefault = parseDefaultValue(row.defaultValue);
    property.defaultValue = row.type === 'array' && !Array.isArray(parsedDefault) ? [parsedDefault] : parsedDefault;
  }

  if (parseBooleanValue(row.autoIncrement)) property.autoIncrement = true;
  if (parseBooleanValue(row.isI18n)) property.isI18n = true;
  if (row.example) property.example = parseExample(row.example);
  if (row.description) property.description = row.description;

  // Array options
  const arrayType = row.subtype || row['arrayOptions.type'];
  if (row.type === 'array' && arrayType) {
    property.arrayOptions = {
      type: arrayType,
    };
    if (row['arrayOptions.maxLength']) {
      property.arrayOptions.maxLength = Number.parseInt(
        row['arrayOptions.maxLength'],
        10,
      );
    }

    if (arrayType === 'enum' && row.values) {
      property.arrayOptions.enumOptions = parseEnumOptions(row.values);
    } else if (row['arrayOptions.enumOptions']) {
      property.arrayOptions.enumOptions = parseEnumOptions(
        row['arrayOptions.enumOptions'],
      );
    }
  }

  // Relationship
  const relType = row.relationship
    ? sheetToRelationshipType(row.relationship)
    : row['rel.type'];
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

/**
 * Convert array of properties to sheet rows (2D array for batch update)
 */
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

/**
 * Convert sheet values (2D array) back to properties
 */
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

// Helper functions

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
