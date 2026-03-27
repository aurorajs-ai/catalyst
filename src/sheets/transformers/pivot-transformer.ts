import type { AuroraPivot, AuroraProperty, SheetPivotData } from '../domain/types.js';

import { CHECKMARK, parseBooleanValue, PROPERTY_HEADERS } from '../domain/types.js';
import { propertyToSheetRow, sheetRowToProperty } from './property-transformer.js';

const PIVOT_SEPARATOR = '\u2550\u2550\u2550\u2550\u2550\u2550';

/**
 * Creates the pivot separator row for the sheet
 */
export function createPivotSeparator(pivotName: string): string[] {
  const separator = `${PIVOT_SEPARATOR} PIVOT: ${pivotName} ${PIVOT_SEPARATOR}`;
  const row = Array.from({ length: PROPERTY_HEADERS.length }).fill('') as string[];
  row[0] = separator;
  return row;
}

/**
 * Check if a row is a pivot separator
 */
export function isPivotSeparator(row: string[]): boolean {
  return row[0]?.includes(PIVOT_SEPARATOR) && row[0]?.includes('PIVOT:');
}

/**
 * Extract pivot name from separator row
 */
export function extractPivotNameFromSeparator(row: string[]): null | string {
  if (!isPivotSeparator(row)) return null;
  const match = row[0].match(/PIVOT:\s*([^\s\u2550]+)/);
  return match ? match[1] : null;
}

/**
 * Creates pivot metadata rows
 */
export function createPivotMetadataRows(pivot: AuroraPivot): string[][] {
  const rows: string[][] = [];
  const emptyPadding = Array.from({ length: PROPERTY_HEADERS.length - 2 }).fill('') as string[];

  rows.push(['Bounded Context', pivot.boundedContextName, ...emptyPadding], ['Module Name', pivot.moduleName, ...emptyPadding], ['Module Names', pivot.moduleNames, ...emptyPadding], ['Aggregate Name', pivot.aggregateName, ...emptyPadding], ['Has OAuth', pivot.hasOAuth ? CHECKMARK : '', ...emptyPadding], ['Has Tenant', pivot.hasTenant ? CHECKMARK : '', ...emptyPadding], [
    'Has Auditing',
    pivot.hasAuditing ? CHECKMARK : '',
    ...emptyPadding,
  ]);

  return rows;
}

/**
 * Parse pivot metadata from rows
 */
export function parsePivotMetadataRows(rows: string[][]): Partial<AuroraPivot> {
  const metadata: Partial<AuroraPivot> = {};

  for (const row of rows) {
    const label = row[0]?.trim();
    const value = row[1]?.trim();

    switch (label) {
      case 'Aggregate Name': {
        metadata.aggregateName = value;
        break;
      }

      case 'Bounded Context': {
        metadata.boundedContextName = value;
        break;
      }

      case 'Has Auditing': {
        metadata.hasAuditing = parseBooleanValue(value);
        break;
      }

      case 'Has OAuth': {
        metadata.hasOAuth = parseBooleanValue(value);
        break;
      }

      case 'Has Tenant': {
        metadata.hasTenant = parseBooleanValue(value);
        break;
      }

      case 'Module Name': {
        metadata.moduleName = value;
        break;
      }

      case 'Module Names': {
        metadata.moduleNames = value;
        break;
      }
    }
  }

  return metadata;
}

/**
 * Converts a pivot to sheet rows (separator + metadata + header + properties)
 */
export function pivotToSheetRows(pivot: AuroraPivot): string[][] {
  const emptyRow = Array.from({ length: PROPERTY_HEADERS.length }).fill('') as string[];
  const rows: string[][] = [
    createPivotSeparator(pivot.moduleName),
    emptyRow,
    ...createPivotMetadataRows(pivot),
    [...emptyRow],
    PROPERTY_HEADERS as string[],
  ];

  for (const prop of pivot.aggregateProperties || []) {
    const propRow = propertyToSheetRow(prop);
    const values = PROPERTY_HEADERS.map((header) => propRow[header] || '');
    rows.push(values);
  }

  return rows;
}

/**
 * Parse pivot section from sheet rows
 */
export function parsePivotFromSheetRows(
  rows: string[][],
): null | SheetPivotData {
  if (rows.length === 0) return null;

  const separatorIdx = rows.findIndex((row) => isPivotSeparator(row));
  if (separatorIdx === -1) return null;

  const pivotName = extractPivotNameFromSeparator(rows[separatorIdx]);
  if (!pivotName) return null;

  const metadataRows: string[][] = [];
  let headerIdx = -1;

  for (let i = separatorIdx + 1; i < rows.length; i++) {
    const row = rows[i];
    if (row[0] === 'name' && row[1] === 'type') {
      headerIdx = i;
      break;
    }

    if (row[0]?.trim()) {
      metadataRows.push(row);
    }
  }

  if (headerIdx === -1) return null;

  const metadata = parsePivotMetadataRows(metadataRows);

  const properties: AuroraProperty[] = [];
  const headers = rows[headerIdx];

  for (let i = headerIdx + 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row[0]?.trim() || isPivotSeparator(row)) break;

    const propObj: Record<string, string> = {};
    for (const [j, header] of headers.entries()) {
      propObj[header] = row[j] || '';
    }

    properties.push(sheetRowToProperty(propObj as never));
  }

  return {
    metadata: {
      aggregateName: metadata.aggregateName || '',
      boundedContextName: metadata.boundedContextName || '',
      hasAuditing: metadata.hasAuditing ? 'TRUE' : 'FALSE',
      hasOAuth: metadata.hasOAuth ? 'TRUE' : 'FALSE',
      hasTenant: metadata.hasTenant ? 'TRUE' : 'FALSE',
      moduleName: metadata.moduleName || pivotName,
      moduleNames: metadata.moduleNames || '',
    },
    pivotName,
    properties: properties.map((p) => propertyToSheetRow(p)),
  };
}

/**
 * Reconstruct pivot object from sheet data
 */
export function sheetPivotDataToPivot(data: SheetPivotData): AuroraPivot {
  return {
    aggregateName: data.metadata.aggregateName,
    aggregateProperties: data.properties.map((p) => sheetRowToProperty(p)),
    boundedContextName: data.metadata.boundedContextName,
    hasAuditing: parseBooleanValue(data.metadata.hasAuditing),
    hasOAuth: parseBooleanValue(data.metadata.hasOAuth),
    hasTenant: parseBooleanValue(data.metadata.hasTenant),
    moduleName: data.metadata.moduleName,
    moduleNames: data.metadata.moduleNames,
  };
}

/**
 * Find all pivot sections in sheet data
 */
export function findAllPivotSections(
  rows: string[][],
): { name: string; startIdx: number }[] {
  const sections: { name: string; startIdx: number }[] = [];

  for (const [i, row] of rows.entries()) {
    if (isPivotSeparator(row)) {
      const name = extractPivotNameFromSeparator(row);
      if (name) {
        sections.push({ name, startIdx: i });
      }
    }
  }

  return sections;
}
