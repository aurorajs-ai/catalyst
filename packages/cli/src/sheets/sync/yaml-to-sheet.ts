import { sheets_v4 } from 'googleapis';
import * as jsYaml from 'js-yaml';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { AuroraProperty, AuroraSchema, SheetPropertyRow } from '../domain/types.ts';

import { SCHEMA_DEFINITION_EXTENSION } from '../../generator/domain/config.ts';
import {
  applyMoves,
  CHECKMARK,
  columnMoves,
  columnWidth,
  getSchemaPath,
  mergeRequiredHeaders,
  PROPERTY_HEADERS,
  renamedHeaders,
  retiredHeaderIndexes,
  toA1Column,
} from '../domain/types.ts';
import {
  normalizeDeprecatedReadonlyKey,
  propertyToSheetRow,
} from '../transformers/property-transformer.ts';
import { createPropertyWithoutPivot } from '../transformers/relationship-transformer.ts';
import {
  formatValidationResult,
  validateSchema,
} from '../validators/schema-validator.ts';

const TEMPLATE_SHEET_NAME = 'TEMPLATE';
const INDEX_SHEET_NAME = 'MODULES';

export interface PushOptions {
  dryRun?: boolean;
  verbose?: boolean;
}

export interface PushResult {
  messages: string[];
  modulesFailed: string[];
  modulesProcessed: number;
  success: boolean;
}

export interface PushContext {
  allBcConfigs: Record<string, { spreadsheetId: string }>;
  boundedContextName: string;
  blueprintPath: string;
  sheetsApi: sheets_v4.Sheets;
  spreadsheetId: string;
}

/** What the relation hyperlink needs to resolve a sheet, here or in another BC. */
export interface HyperlinkContext {
  allBcConfigs: Record<string, { spreadsheetId: string }>;
  currentBcName: string;
  externalSheetIdsCache: Map<string, Map<string, number>>;
  sheetsApi: sheets_v4.Sheets;
}

/** Push YAML schemas of one bounded context to its Google Sheet. */
export async function pushBoundedContext(
  context: PushContext,
  options: PushOptions = {},
): Promise<PushResult> {
  const result: PushResult = {
    messages: [],
    modulesFailed: [],
    modulesProcessed: 0,
    success: true,
  };

  try {
    const bcPath = join(context.blueprintPath, context.boundedContextName);

    if (!existsSync(bcPath)) {
      throw new Error(`Bounded context path not found: ${bcPath}`);
    }

    const yamlFiles = readdirSync(bcPath);
    const schemas: AuroraSchema[] = [];

    for (const file of yamlFiles) {
      if (!file.endsWith(SCHEMA_DEFINITION_EXTENSION)) continue;

      const filePath = join(bcPath, file);
      const content = readFileSync(filePath, 'utf8');
      const schema = jsYaml.load(content) as AuroraSchema;
      // The sheets sync reads YAML directly and never calls `loadSchema` — the
      // one place that normalizes the deprecated `readonly` spelling. Without
      // this, a property still declared `readonly: true` renders an empty
      // (unchecked) cell in the pushed sheet.
      normalizeDeprecatedReadonlyKey(schema.aggregateProperties);

      const validation = validateSchema(schema);
      if (!validation.isValid) {
        result.messages.push(
          `Validation failed for ${file}:`,
          formatValidationResult(validation),
        );
        result.modulesFailed.push(schema.moduleName);
        result.success = false;
        continue;
      }

      schemas.push(schema);
    }

    if (options.dryRun) {
      result.messages.push(
        `[DRY RUN] Would push ${schemas.length} modules to spreadsheet ${context.spreadsheetId}`,
      );
      result.modulesProcessed = schemas.length;
      return result;
    }

    const { sheetsApi, spreadsheetId } = context;

    // Module sheets must exist BEFORE we collect IDs for the relation links.
    for (const schema of schemas) {
      await ensureSheetExists(sheetsApi, spreadsheetId, schema.moduleName);
    }

    const moduleSheetIds = await getSheetIdMap(sheetsApi, spreadsheetId);

    const hyperlinkContext: HyperlinkContext = {
      allBcConfigs: context.allBcConfigs,
      currentBcName: context.boundedContextName,
      externalSheetIdsCache: new Map(),
      sheetsApi,
    };

    for (const schema of schemas) {
      try {
        await updateModuleSheet(
          sheetsApi,
          spreadsheetId,
          schema,
          moduleSheetIds,
          hyperlinkContext,
        );
        result.modulesProcessed++;
        result.messages.push(`Updated: ${schema.moduleName}`);
      } catch (error) {
        const err = error as Error;
        result.modulesFailed.push(schema.moduleName);
        result.messages.push(`Failed: ${schema.moduleName} - ${err.message}`);
        result.success = false;
      }
    }

    // MODULES index must update AFTER module sheets exist (it references them).
    await updateIndexSheet(sheetsApi, spreadsheetId, schemas);
    result.messages.push(
      `Updated MODULES sheet with ${schemas.length} modules`,
    );

    // Reorder sheets: MODULES -> [modules alphabetically] -> TEMPLATE -> DATA
    await reorderSheets(sheetsApi, spreadsheetId, schemas);
  } catch (error) {
    const err = error as Error;
    result.success = false;
    result.messages.push(`Error: ${err.message}`);
  }

  return result;
}

async function readIndexHeaders(
  api: sheets_v4.Sheets,
  spreadsheetId: string,
): Promise<string[]> {
  const response = await api.spreadsheets.values.get({
    range: `'${INDEX_SHEET_NAME}'!1:1`,
    spreadsheetId,
  });
  return (response.data.values?.[0] || []) as string[];
}

/** Read a value from `schema` at the given path (uses `:` as nested separator). */
function getSchemaValue(schema: AuroraSchema, path: string): unknown {
  const schemaPath = getSchemaPath(path);
  const parts = schemaPath.split(':');
  let value: unknown = schema;

  for (const part of parts) {
    if (value && typeof value === 'object') {
      value = (value as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }

  return value;
}

function getBoundedContextFromPath(modulePath: string): string {
  const parts = modulePath.split('/');
  return parts[0] || '';
}

function formatCellValue(
  value: unknown,
  header: string,
  sheetId: number,
  schema: AuroraSchema,
): string {
  if (header === 'moduleName') {
    return `=HYPERLINK("#gid=${sheetId}", "${schema.moduleName}")`;
  }

  if (typeof value === 'boolean') {
    return value ? CHECKMARK : '';
  }

  return value?.toString() || '';
}

async function updateIndexSheet(
  api: sheets_v4.Sheets,
  spreadsheetId: string,
  schemas: AuroraSchema[],
): Promise<void> {
  await ensureSheetExists(api, spreadsheetId, INDEX_SHEET_NAME);

  const headers = await readIndexHeaders(api, spreadsheetId);

  if (headers.length === 0) {
    throw new Error(
      `No headers found in ${INDEX_SHEET_NAME} sheet. Please add headers in row 1.`,
    );
  }

  const dataRows: string[][] = [];

  for (const schema of schemas) {
    const sheetId = await getSheetIdByName(
      api,
      spreadsheetId,
      schema.moduleName,
    );
    const row = headers.map((header) => {
      const value = getSchemaValue(schema, header);
      return formatCellValue(value, header, sheetId, schema);
    });
    dataRows.push(row);
  }

  const lastColumn = toA1Column(headers.length);

  await api.spreadsheets.values.clear({
    range: `'${INDEX_SHEET_NAME}'!A2:${lastColumn}`,
    spreadsheetId,
  });

  if (dataRows.length > 0) {
    await api.spreadsheets.values.update({
      range: `'${INDEX_SHEET_NAME}'!A2`,
      requestBody: { values: dataRows },
      spreadsheetId,
      valueInputOption: 'USER_ENTERED',
    });

    const modulesSheetId = await getSheetIdByName(
      api,
      spreadsheetId,
      INDEX_SHEET_NAME,
    );

    await api.spreadsheets.batchUpdate({
      requestBody: {
        requests: [
          {
            updateDimensionProperties: {
              fields: 'pixelSize',
              properties: { pixelSize: 20 },
              range: {
                dimension: 'ROWS',
                endIndex: 1 + dataRows.length,
                sheetId: modulesSheetId,
                startIndex: 1,
              },
            },
          },
          {
            clearBasicFilter: { sheetId: modulesSheetId },
          },
          {
            setBasicFilter: {
              filter: {
                range: {
                  endColumnIndex: headers.length,
                  endRowIndex: 1 + dataRows.length,
                  sheetId: modulesSheetId,
                  startColumnIndex: 0,
                  startRowIndex: 0,
                },
              },
            },
          },
        ],
      },
      spreadsheetId,
    });
  }
}

/** Reorder: MODULES → [modules alphabetically] → TEMPLATE → DATA. */
async function reorderSheets(
  api: sheets_v4.Sheets,
  spreadsheetId: string,
  schemas: AuroraSchema[],
): Promise<void> {
  const spreadsheet = await api.spreadsheets.get({ spreadsheetId });
  const sheets = spreadsheet.data.sheets || [];

  const moduleNames = schemas.map((s) => s.moduleName).sort();
  const desiredOrder = [
    INDEX_SHEET_NAME,
    ...moduleNames,
    TEMPLATE_SHEET_NAME,
    'DATA',
  ];

  const requests: { updateSheetProperties: object }[] = [];

  for (const [i, sheetName] of desiredOrder.entries()) {
    const sheet = sheets.find((s) => s.properties?.title === sheetName);

    if (sheet?.properties?.sheetId !== undefined) {
      requests.push({
        updateSheetProperties: {
          fields: 'index',
          properties: {
            index: i,
            sheetId: sheet.properties.sheetId,
          },
        },
      });
    }
  }

  if (requests.length > 0) {
    await api.spreadsheets.batchUpdate({
      requestBody: { requests },
      spreadsheetId,
    });
  }
}

async function readModuleHeaders(
  api: sheets_v4.Sheets,
  spreadsheetId: string,
  sheetName: string,
): Promise<string[]> {
  const response = await api.spreadsheets.values.get({
    range: `'${sheetName}'!1:1`,
    spreadsheetId,
  });
  return (response.data.values?.[0] || []) as string[];
}

/** Last segment of a module path: `iam/user` -> `user`, the name of its sheet. */
function getModuleNameFromPath(modulePath: string): string {
  const parts = modulePath.split('/');
  return parts.at(-1) || '';
}

/**
 * Build one property's row.
 *
 * `rel.aggregateName` carries the link to the related module's sheet, inherited
 * from the retired `master` column. The two names differ and both are needed: a
 * sheet is named after the MODULE (`user`), while the cell shows the AGGREGATE
 * (`IamUser`), so the lookup goes through `rel.modulePath` and the aggregate is
 * only the label. Looking the sheet up by the displayed text would never hit.
 */
export async function mapPropertyToRow(
  prop: AuroraProperty,
  headers: string[],
  moduleSheetIds: Map<string, number>,
  hyperlinkContext: HyperlinkContext,
): Promise<string[]> {
  const propRow = propertyToSheetRow(prop);
  const row: string[] = [];

  for (const header of headers) {
    const value = propRow[header as keyof SheetPropertyRow];

    if (header === 'rel.aggregateName' && value && prop.relationship?.modulePath) {
      const { modulePath } = prop.relationship;
      const moduleName = getModuleNameFromPath(modulePath);

      const internalSheetId = moduleSheetIds.get(moduleName);
      if (internalSheetId !== undefined) {
        row.push(`=HYPERLINK("#gid=${internalSheetId}", "${value}")`);
        continue;
      }

      const externalBcName = getBoundedContextFromPath(modulePath);
      const externalBcConfig = hyperlinkContext.allBcConfigs[externalBcName];

      if (
        externalBcConfig &&
        externalBcName !== hyperlinkContext.currentBcName
      ) {
        let externalSheetIds =
          hyperlinkContext.externalSheetIdsCache.get(externalBcName);
        if (!externalSheetIds) {
          externalSheetIds = await getSheetIdMap(
            hyperlinkContext.sheetsApi,
            externalBcConfig.spreadsheetId,
          );
          hyperlinkContext.externalSheetIdsCache.set(
            externalBcName,
            externalSheetIds,
          );
        }

        const externalSheetId = externalSheetIds.get(moduleName);
        if (externalSheetId !== undefined) {
          const externalUrl = `https://docs.google.com/spreadsheets/d/${externalBcConfig.spreadsheetId}/edit#gid=${externalSheetId}`;
          row.push(`=HYPERLINK("${externalUrl}", "${value}")`);
          continue;
        }
      }

      row.push(value);
      continue;
    }

    row.push(value || '');
  }

  return row;
}

/** Sheet title -> sheet id, for the relation links. */
async function getSheetIdMap(
  api: sheets_v4.Sheets,
  spreadsheetId: string,
): Promise<Map<string, number>> {
  const spreadsheet = await api.spreadsheets.get({ spreadsheetId });
  const map = new Map<string, number>();

  for (const sheet of spreadsheet.data.sheets || []) {
    const title = sheet.properties?.title;
    const sheetId = sheet.properties?.sheetId;
    if (title && sheetId !== null && sheetId !== undefined) {
      map.set(title, sheetId);
    }
  }

  return map;
}

async function updateModuleSheet(
  api: sheets_v4.Sheets,
  spreadsheetId: string,
  schema: AuroraSchema,
  moduleSheetIds: Map<string, number>,
  hyperlinkContext: HyperlinkContext,
): Promise<void> {
  const sheetName = schema.moduleName;

  await ensureSheetExists(api, spreadsheetId, sheetName);

  const existingHeaders = await readModuleHeaders(api, spreadsheetId, sheetName);

  if (existingHeaders.length === 0) {
    throw new Error(
      `No headers found in sheet '${sheetName}'. Please ensure TEMPLATE has headers in row 1.`,
    );
  }

  // Retire, rename, then fill the gaps — in that order. Each step shifts the
  // columns, so every later step has to run against the row 1 that survives.
  const prunedHeaders = await deleteRetiredColumns(
    api,
    spreadsheetId,
    sheetName,
    existingHeaders,
  );

  const renamedColumns = await renameHeaderColumns(
    api,
    spreadsheetId,
    sheetName,
    prunedHeaders,
  );

  // A YAML key with no column in row 1 is silently invisible in the spreadsheet,
  // which is how `readonly`, `unsigned`, `indexName` and `indexFields` went
  // missing. Append what the sheet lacks so a key added to the contract reaches
  // every sheet on the next push, without hand-editing row 1 of each one.
  const appendedHeaders = mergeRequiredHeaders(renamedColumns);

  if (appendedHeaders.length > renamedColumns.length) {
    await appendHeaderColumns(api, spreadsheetId, sheetName, {
      existingHeaders: renamedColumns,
      headers: appendedHeaders,
    });
  }

  // Last, on the final column set: the append leaves new columns at the far
  // right, so the order pass is what puts them beside the columns they qualify.
  const headers = await reorderColumns(
    api,
    spreadsheetId,
    sheetName,
    appendedHeaders,
    PROPERTY_HEADERS as string[],
  );

  await applyColumnWidths(api, spreadsheetId, sheetName, headers);

  const dataRows: string[][] = [];

  for (const prop of schema.aggregateProperties || []) {
    dataRows.push(
       
      await mapPropertyToRow(
        createPropertyWithoutPivot(prop),
        headers,
        moduleSheetIds,
        hyperlinkContext,
      ),
    );
  }

  const lastColumn = toA1Column(headers.length);

  await api.spreadsheets.values.clear({
    range: `'${sheetName}'!A2:${lastColumn}`,
    spreadsheetId,
  });

  if (dataRows.length > 0) {
    await api.spreadsheets.values.update({
      range: `'${sheetName}'!A2`,
      requestBody: { values: dataRows },
      spreadsheetId,
      valueInputOption: 'USER_ENTERED',
    });

    const moduleSheetId = await getSheetIdByName(api, spreadsheetId, sheetName);
    await api.spreadsheets.batchUpdate({
      requestBody: {
        requests: [
          {
            clearBasicFilter: { sheetId: moduleSheetId },
          },
          {
            setBasicFilter: {
              filter: {
                range: {
                  endColumnIndex: headers.length,
                  endRowIndex: 1 + dataRows.length,
                  sheetId: moduleSheetId,
                  startColumnIndex: 0,
                  startRowIndex: 0,
                },
              },
            },
          },
        ],
      },
      spreadsheetId,
    });
  }
}

/**
 * Add the missing header cells to row 1, growing the grid first when needed.
 *
 * Two traps here. A `values.update` past the sheet's `columnCount` is REJECTED
 * ("tried writing to column [AF]") instead of growing the sheet, so the grid has
 * to be widened first. And row 1 is rewritten only from the first new column
 * onwards: `readModuleHeaders` reads FORMATTED values, so writing the whole row
 * back would flatten any header cell that is a formula into its rendered text.
 */
/**
 * The sheet's id and grid width, or an error naming the sheet.
 *
 * An unknown grid must stop the module, never default to a number: a missing
 * `columnCount` read as 0 would ask for `headers.length` EXTRA columns on every
 * push, widening the sheet without bound, and a missing `sheetId` would skip the
 * growth and let the write fail with an opaque 'tried writing to column [AF]'.
 */
async function readSheetGrid(
  api: sheets_v4.Sheets,
  spreadsheetId: string,
  sheetName: string,
): Promise<{ columnCount: null | number; sheetId: number }> {
  const spreadsheet = await api.spreadsheets.get({
    fields: 'sheets(properties(gridProperties/columnCount,sheetId,title))',
    spreadsheetId,
  });
  const properties = spreadsheet.data.sheets?.find(
    (s) => s.properties?.title === sheetName,
  )?.properties;

  const sheetId = properties?.sheetId;

  // Checked FIRST, and on its own: every column operation needs the id, only the
  // append needs the width. Validating the width here would fail a delete or a
  // rename for a value they never read, and would report the wrong cause when
  // the sheet is simply absent.
  if (sheetId === null || sheetId === undefined) {
    throw new Error(
      `Cannot resolve the sheet id of '${sheetName}'. Refusing to change its columns.`,
    );
  }

  return { columnCount: properties?.gridProperties?.columnCount ?? null, sheetId };
}

/**
 * Rename the headers a sheet still carries under an old name, in place.
 *
 * Only the header cell is rewritten, so the column keeps its position, width and
 * formatting. A rename CLAIMS its target name: when another column already
 * answers to it, that column is deleted first — two columns of the same name
 * would make every header lookup pick whichever came first.
 *
 * Returns row 1 as it stands afterwards.
 */
export async function renameHeaderColumns(
  api: sheets_v4.Sheets,
  spreadsheetId: string,
  sheetName: string,
  headers: string[],
): Promise<string[]> {
  let current = [...headers];
  const renames = renamedHeaders(current);
  if (renames.length === 0) return current;

  const { sheetId } = await readSheetGrid(api, spreadsheetId, sheetName);

  for (const { from, to } of renames) {
    const taken = current.indexOf(to);

    if (taken !== -1) {
       
      await api.spreadsheets.batchUpdate({
        requestBody: {
          requests: [
            {
              deleteDimension: {
                range: {
                  dimension: 'COLUMNS',
                  endIndex: taken + 1,
                  sheetId,
                  startIndex: taken,
                },
              },
            },
          ],
        },
        spreadsheetId,
      });
      current = current.filter((_, index) => index !== taken);
    }

    const column = current.indexOf(from);
     
    await api.spreadsheets.values.update({
      range: `'${sheetName}'!${toA1Column(column + 1)}1`,
      requestBody: { values: [[to]] },
      spreadsheetId,
      valueInputOption: 'RAW',
    });
    current[column] = to;
  }

  return current;
}

/**
 * Delete the retired columns from row 1 and return the headers that remain.
 *
 * DESTRUCTIVE and deliberate: `deleteDimension` removes the whole column, its
 * data included, and shifts everything to its right. Each retired column either
 * duplicated a key another column carries in both directions, or holds a key the
 * YAML owns alone — see `REMOVED_PROPERTY_COLUMNS`.
 */
export async function deleteRetiredColumns(
  api: sheets_v4.Sheets,
  spreadsheetId: string,
  sheetName: string,
  headers: string[],
): Promise<string[]> {
  const indexes = retiredHeaderIndexes(headers);
  if (indexes.length === 0) return headers;

  const { sheetId } = await readSheetGrid(api, spreadsheetId, sheetName);

  await api.spreadsheets.batchUpdate({
    requestBody: {
      // Already highest-index-first: deleting a column shifts the ones to its
      // right, so a low-to-high sweep would delete the wrong columns.
      requests: indexes.map((startIndex) => ({
        deleteDimension: {
          range: {
            dimension: 'COLUMNS',
            endIndex: startIndex + 1,
            sheetId,
            startIndex,
          },
        },
      })),
    },
    spreadsheetId,
  });

  const retired = new Set(indexes);
  return headers.filter((_, index) => !retired.has(index));
}

/**
 * Put the columns in canonical order, moving each one with its data and format.
 *
 * `moveDimension` reads `destinationIndex` in the coordinate space BEFORE the
 * column is removed, so a move to the RIGHT needs `to + 1`. `columnMoves` never
 * plans one — it always pulls the wanted column LEFT into place — but the offset
 * stays here so the call is correct whatever the plan says. Every move is planned
 * against the order the previous one left, so they go one request at a time, in
 * sequence: batching them would apply stale indexes.
 *
 * Returns row 1 as it stands afterwards.
 */
export async function reorderColumns(
  api: sheets_v4.Sheets,
  spreadsheetId: string,
  sheetName: string,
  headers: string[],
  desired: string[],
): Promise<string[]> {
  const moves = columnMoves(headers, desired);
  if (moves.length === 0) return headers;

  const { sheetId } = await readSheetGrid(api, spreadsheetId, sheetName);

  for (const { from, to } of moves) {
     
    await api.spreadsheets.batchUpdate({
      requestBody: {
        requests: [
          {
            moveDimension: {
              destinationIndex: to > from ? to + 1 : to,
              source: {
                dimension: 'COLUMNS',
                endIndex: from + 1,
                sheetId,
                startIndex: from,
              },
            },
          },
        ],
      },
      spreadsheetId,
    });
  }

  return applyMoves(headers, moves);
}

/**
 * Size every column for what it holds. Google defaults them all to 100, which
 * truncates a description and wastes a third of the screen on a checkmark.
 */
export async function applyColumnWidths(
  api: sheets_v4.Sheets,
  spreadsheetId: string,
  sheetName: string,
  headers: string[],
): Promise<void> {
  if (headers.length === 0) return;

  const { sheetId } = await readSheetGrid(api, spreadsheetId, sheetName);

  await api.spreadsheets.batchUpdate({
    requestBody: {
      requests: headers.map((header, index) => ({
        updateDimensionProperties: {
          fields: 'pixelSize',
          properties: { pixelSize: columnWidth(header) },
          range: {
            dimension: 'COLUMNS',
            endIndex: index + 1,
            sheetId,
            startIndex: index,
          },
        },
      })),
    },
    spreadsheetId,
  });
}

export async function appendHeaderColumns(
  api: sheets_v4.Sheets,
  spreadsheetId: string,
  sheetName: string,
  { existingHeaders, headers }: { existingHeaders: string[]; headers: string[] },
): Promise<void> {
  const { columnCount, sheetId } = await readSheetGrid(
    api,
    spreadsheetId,
    sheetName,
  );

  // Never read an unknown width as 0: that would ask for `headers.length` EXTRA
  // columns on every push, widening the sheet without bound.
  if (columnCount === null) {
    throw new Error(
      `Cannot read the column count of sheet '${sheetName}'. Refusing to add the ${
        headers.length - existingHeaders.length
      } missing header columns without knowing the grid width.`,
    );
  }

  if (columnCount < headers.length) {
    await api.spreadsheets.batchUpdate({
      requestBody: {
        requests: [
          {
            appendDimension: {
              dimension: 'COLUMNS',
              length: headers.length - columnCount,
              sheetId,
            },
          },
        ],
      },
      spreadsheetId,
    });
  }

  const firstNewColumn = toA1Column(existingHeaders.length + 1);

  await api.spreadsheets.values.update({
    range: `'${sheetName}'!${firstNewColumn}1`,
    requestBody: { values: [headers.slice(existingHeaders.length)] },
    spreadsheetId,
    valueInputOption: 'RAW',
  });
}

async function getTemplateSheetId(
  api: sheets_v4.Sheets,
  spreadsheetId: string,
): Promise<null | number> {
  const spreadsheet = await api.spreadsheets.get({ spreadsheetId });
  const templateSheet = spreadsheet.data.sheets?.find(
    (s) => s.properties?.title === TEMPLATE_SHEET_NAME,
  );
  return templateSheet?.properties?.sheetId ?? null;
}

/** Ensure a sheet with `sheetName` exists, duplicating TEMPLATE when present, else creating empty. */
async function ensureSheetExists(
  api: sheets_v4.Sheets,
  spreadsheetId: string,
  sheetName: string,
): Promise<void> {
  const spreadsheet = await api.spreadsheets.get({ spreadsheetId });
  const exists = spreadsheet.data.sheets?.some(
    (s) => s.properties?.title === sheetName,
  );

  if (exists) {
    return;
  }

  const templateSheetId = await getTemplateSheetId(api, spreadsheetId);

  await (templateSheetId === null ? api.spreadsheets.batchUpdate({
      requestBody: {
        requests: [
          {
            addSheet: {
              properties: { title: sheetName },
            },
          },
        ],
      },
      spreadsheetId,
    }) : api.spreadsheets.batchUpdate({
      requestBody: {
        requests: [
          {
            duplicateSheet: {
              insertSheetIndex: 1,
              newSheetName: sheetName,
              sourceSheetId: templateSheetId,
            },
          },
        ],
      },
      spreadsheetId,
    }));
}

async function getSheetIdByName(
  api: sheets_v4.Sheets,
  spreadsheetId: string,
  sheetName: string,
): Promise<number> {
  const spreadsheet = await api.spreadsheets.get({ spreadsheetId });
  const sheet = spreadsheet.data.sheets?.find(
    (s) => s.properties?.title === sheetName,
  );
  return sheet?.properties?.sheetId || 0;
}
