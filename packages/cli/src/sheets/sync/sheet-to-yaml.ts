import { sheets_v4 } from 'googleapis';
import * as jsYaml from 'js-yaml';
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import type { AuroraPivot, AuroraProperty, AuroraSchema, SheetPropertyRow } from '../domain/types.js';

import { SCHEMA_DEFINITION_EXTENSION } from '../../generator/domain/config.js';
import { validatePropertyFlags } from '../../generator/domain/schema-loader.js';
import { sheetControlledHeaders } from '../domain/types.js';
import {
  extractPivotNameFromSeparator,
  isPivotSeparator,
  parsePivotMetadataRows,
} from '../transformers/pivot-transformer.js';
import {
  normalizeDeprecatedReadonlyKey,
  sheetRowToProperty,
} from '../transformers/property-transformer.js';

// Sheets to exclude from module processing (system sheets)
const EXCLUDED_SHEETS = new Set(['DATA', 'MODULES', 'TEMPLATE']);

export interface PullOptions {
  backup?: boolean;
  dryRun?: boolean;
  verbose?: boolean;
}

export interface PullResult {
  backupPath?: string;
  messages: string[];
  modulesFailed: string[];
  modulesProcessed: number;
  success: boolean;
}

export interface PullContext {
  backupsPath: string;
  boundedContextName: string;
  blueprintPath: string;
  sheetsApi: sheets_v4.Sheets;
  spreadsheetId: string;
}

/** Pull schemas from one BC's Google Sheet into local YAML files. */
export async function pullBoundedContext(
  context: PullContext,
  options: PullOptions = {},
): Promise<PullResult> {
  const result: PullResult = {
    messages: [],
    modulesFailed: [],
    modulesProcessed: 0,
    success: true,
  };

  try {
    const bcPath = join(context.blueprintPath, context.boundedContextName);

    if (options.backup !== false) {
      const backupPath = createBackup(
        context.backupsPath,
        context.blueprintPath,
        context.boundedContextName,
      );
      if (backupPath) {
        result.backupPath = backupPath;
        result.messages.push(`Backup created: ${backupPath}`);
      }
    }

    const { sheetsApi, spreadsheetId } = context;

    // Get all sheets in the spreadsheet
    const spreadsheet = await sheetsApi.spreadsheets.get({ spreadsheetId });

    const sheets = spreadsheet.data.sheets || [];
    const moduleSheets = sheets.filter(
      (s) =>
        s.properties?.title && !EXCLUDED_SHEETS.has(s.properties.title),
    );

    if (options.dryRun) {
      result.messages.push(
        `[DRY RUN] Would pull ${moduleSheets.length} modules from spreadsheet`,
      );
      result.modulesProcessed = moduleSheets.length;
      return result;
    }

    // Ensure output directory exists
    mkdirSync(bcPath, { recursive: true });

    // Process each module sheet
    for (const sheet of moduleSheets) {
      const sheetName = sheet.properties!.title!;

      try {
        // Try to read existing YAML to preserve metadata and fields not in spreadsheet
        const existingFilePath = join(bcPath, `${sheetName}${SCHEMA_DEFINITION_EXTENSION}`);
        let existingSchema: AuroraSchema | undefined;
        let existingYamlContent: string | undefined;

        if (existsSync(existingFilePath)) {
          existingYamlContent = readFileSync(existingFilePath, 'utf8');
          existingSchema = jsYaml.load(existingYamlContent) as AuroraSchema;
          // The sheets sync reads YAML directly and never calls `loadSchema`
          // — the one place that normalizes the deprecated `readonly`
          // spelling. Without this, a property still declared
          // `readonly: true` survives the `{ ...existing }` spread inside
          // `mergeProperties` alongside a freshly written `readOnly`, so the
          // pulled YAML ends up declaring BOTH spellings — which the next
          // `catalyst generate` rejects at load time.
          normalizeDeprecatedReadonlyKey(existingSchema.aggregateProperties);
        }

        const schema = await readModuleSheet(
          sheetsApi,
          spreadsheetId,
          sheetName,
          existingSchema,
          context.boundedContextName,
        );

        if (!schema) {
          result.messages.push(`Skipped: ${sheetName} (empty or invalid)`);
          continue;
        }

        const filePath = join(bcPath, `${sheetName}${SCHEMA_DEFINITION_EXTENSION}`);

        // Ensure descriptions end with newline for proper YAML folded style
        normalizeDescriptions(schema);

        let yamlContent = jsYaml.dump(schema, {
          indent: 2,
          lineWidth: 500,
          noRefs: true,
          quoteStyle: 'double',
        });

        yamlContent = convertArraysToInlineFormat(yamlContent);

        if (existingYamlContent && existingSchema) {
          yamlContent = restoreOriginalDescriptions(
            yamlContent,
            existingYamlContent,
            schema,
            existingSchema,
          );
        }

        if (!yamlContent.endsWith('\n')) {
          yamlContent += '\n';
        }

        // Check if content actually changed
        if (existingYamlContent) {
          const existingNormalized =
            normalizeYamlForComparison(existingYamlContent);
          const newNormalized = normalizeYamlForComparison(yamlContent);

          if (existingNormalized === newNormalized) {
            result.modulesProcessed++;
            result.messages.push(`Pulled: ${sheetName} (no changes)`);
            continue;
          }
        }

        writeFileSync(filePath, yamlContent, 'utf8');
        result.modulesProcessed++;
        result.messages.push(`Pulled: ${sheetName}`);
      } catch (error) {
        const err = error as Error;
        result.modulesFailed.push(sheetName);
        result.messages.push(`Failed: ${sheetName} - ${err.message}`);
        result.success = false;
      }
    }
  } catch (error) {
    const err = error as Error;
    result.success = false;
    result.messages.push(`Error: ${err.message}`);
  }

  return result;
}

export async function readModuleSheet(
  api: sheets_v4.Sheets,
  spreadsheetId: string,
  sheetName: string,
  existingSchema?: AuroraSchema,
  // Only meaningful when `existingSchema` is absent (a brand-new module):
  // there is no YAML on disk yet to read the real `boundedContextName`
  // from, so the caller (`pullBoundedContext`) threads its own
  // `context.boundedContextName` through here instead of leaving the
  // constructed schema with an empty one (see the `propertyPath` fix below).
  boundedContextName = '',
): Promise<AuroraSchema | null> {
  const response = await api.spreadsheets.values.get({
    // The sheet name alone means "every populated cell". An `A:Z` cap silently
    // hid every column past the 26th, so a key whose column sits beyond Z was
    // written by the push and never read back by the pull.
    range: `'${sheetName}'`,
    spreadsheetId,
  });

  const rows = response.data.values || [];
  if (rows.length < 2) return null;

  const headers = rows[0] as (keyof SheetPropertyRow)[];

  if (!headers.includes('name') || !headers.includes('type')) {
    return null;
  }

  const { pivots, propertyRows } = splitSheetRows(rows);

  // Which columns this sheet actually speaks for. Only the module's OWN rows
  // count: a pivot block has its own header row, in a different column order, so
  // a cell there says nothing about this sheet's row 1. And a required column no
  // push has filled yet must not read as "the user cleared these keys".
  const controlledHeaders = sheetControlledHeaders(headers, propertyRows);

  const properties: AuroraProperty[] = [];

  for (const row of propertyRows) {
    const propObj: Record<string, string> = {};
    for (const [j, header] of headers.entries()) {
      propObj[header] = row[j] || '';
    }

    const sheetProperty = sheetRowToProperty(
      propObj as unknown as SheetPropertyRow,
    );

    if (existingSchema) {
      const existingProp = existingSchema.aggregateProperties?.find(
        (p) => p.name === sheetProperty.name,
      );
      if (existingProp) {
        const merged = mergeProperties(
          existingProp,
          sheetProperty,
          controlledHeaders,
        );
        properties.push(merged);
      } else {
        properties.push(sheetProperty);
      }
    } else {
      properties.push(sheetProperty);
    }
  }

  const schema: AuroraSchema = existingSchema
    ? {
        ...existingSchema,
        aggregateProperties: properties,
      }
    : {
        aggregateName: toPascalCase(sheetName),
        aggregateProperties: properties,
        boundedContextName,
        moduleName: sheetName,
        moduleNames: sheetName + 's',
        version: '0.0.1',
      };

  if (existingSchema?.description && schema.description) {
    const existingNorm = normalizeText(existingSchema.description);
    const currentNorm = normalizeText(schema.description);
    if (existingNorm === currentNorm) {
      schema.description = existingSchema.description;
    }
  }

  const newlyAttachedPivotIndices = mergePivotsIntoProperties(
    schema.aggregateProperties,
    pivots,
  );

  // Fail loudly here rather than writing a YAML `catalyst generate` refuses
  // forever, by reusing the LOADER'S OWN validation
  // (`generator/domain/schema-loader.ts`'s `validatePropertyFlags`) instead
  // of a hand-maintained copy of its rules (add-create-only-property-semantics).
  // Runs on a VALIDATION-ONLY clone of `schema.aggregateProperties` (built
  // below), AFTER `mergePivotsIntoProperties` above, so it validates exactly
  // what gets written to disk: a pivot row whose edits are discarded because
  // the many-to-many already has a pivot (see `mergePivotsIntoProperties`)
  // is never checked, and a pivot row that DOES get written is checked with
  // its real `relationship.pivot` shape — the loader recurses into it the
  // same way `catalyst generate` will.
  //
  // Of the seven rules `validatePropertyFlags` enforces, exactly ONE reads
  // `excludedOperations` — `createOnly` requires its own scope's
  // `excludedOperations` to include `'upsert'`. The other six never look at
  // it, so they still run unconditionally below, on every pull, same as the
  // loader. That one rule is the only one this pull ever defers, and only
  // for a scope with NO real source of `excludedOperations` to check
  // against yet:
  //
  // - the whole MODULE, when there is no `existingSchema` — a brand-new
  //   module the sheet is creating for the first time. No sheet column
  //   carries `excludedOperations`, and there is no YAML on disk either, so
  //   the author has had no way to declare it;
  // - a many-to-many's PIVOT, exactly when `mergePivotsIntoProperties` just
  //   attached it FROM the sheet's own pivot block (`newlyAttachedPivotIndices`
  //   above) — the pivot never existed in the YAML before this pull, so its
  //   `excludedOperations` is equally undeclared. An ALREADY-existing pivot
  //   keeps its real `excludedOperations` untouched (preserved by
  //   `mergeProperties`'s spread) and is still enforced as-is.
  //
  // Deferring the check for those two cases is NOT a silent bypass: this
  // pull still writes the YAML exactly as the sheet declared it (with
  // `createOnly: true`, never a fabricated `excludedOperations`), and the
  // NEXT `catalyst generate` runs the SAME rule against a real, on-disk YAML
  // the author can now edit — something a sheet-only scope never offered.
  const propertiesForValidation = structuredClone(
    schema.aggregateProperties,
  ) as AuroraProperty[];

  for (const index of newlyAttachedPivotIndices) {
    const pivot = propertiesForValidation[index]?.relationship?.pivot;
    if (pivot && pivot.excludedOperations === undefined) {
      pivot.excludedOperations = ['upsert'];
    }
  }

  const excludedOperationsForValidation = existingSchema
    ? existingSchema.excludedOperations
    : ['upsert'];

  try {
    // The cast below widens, it does not lie: `validatePropertyFlags`
    // deliberately types its `properties` parameter as `Record<string,
    // unknown>[]` (it validates raw parsed-YAML bags too, from
    // `catalyst generate`'s own load path), and TypeScript's structural
    // typing refuses that widening implicitly for a NAMED interface without
    // its own index signature — `AuroraProperty` carries every field the
    // function reads (`readOnly`, `createOnly`, `type`, `primaryKey`,
    // `autoIncrement`, `isI18n`, `relationship.pivot.aggregateProperties`),
    // so nothing is hidden, only the interface's name.
    validatePropertyFlags(
      propertiesForValidation as unknown as Record<string, unknown>[],
      schema.aggregateName,
      schema.boundedContextName,
      schema.moduleName,
      excludedOperationsForValidation,
      `${sheetName}${SCHEMA_DEFINITION_EXTENSION}`,
    );
  } catch (error) {
    const err = error as Error;
    throw new Error(
      `Sheet "${sheetName}" cannot be pulled — it would write a YAML that "catalyst generate" refuses to load: ${err.message}`,
    );
  }

  return schema;
}

/**
 * Split a sheet's grid into the module's own property rows and its pivot blocks.
 *
 * A pivot block carries its own header row, in `PROPERTY_HEADERS` order rather
 * than this sheet's row 1, so its cells line up with different columns. Mixing
 * them into a positional read of row 1 makes a pivot cell speak for a column it
 * has nothing to do with.
 */
export function splitSheetRows(rows: string[][]): {
  pivots: Map<string, AuroraPivot>;
  propertyRows: string[][];
} {
  const pivots = new Map<string, AuroraPivot>();
  const propertyRows: string[][] = [];

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];

    if (!row[0]?.trim()) continue;

    if (isPivotSeparator(row)) {
      const pivotName = extractPivotNameFromSeparator(row);
      if (pivotName) {
        const { endIdx, pivot } = parsePivotSection(rows, i);
        if (pivot) {
          pivots.set(pivotName, pivot);
        }

        i = endIdx - 1;
      }

      continue;
    }

    propertyRows.push(row);
  }

  return { pivots, propertyRows };
}

/** Convert multiline arrays to inline format for `enumOptions`, `decimals`, `defaultValue`. */
function convertArraysToInlineFormat(yamlContent: string): string {
  const inlineArrayKeys = ['enumOptions', 'decimals', 'defaultValue'];

  const lines = yamlContent.split('\n');
  const result: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    let foundKey = false;
    for (const key of inlineArrayKeys) {
      if ((trimmed === `${key}:` || trimmed.startsWith(`${key}: `)) && i + 1 < lines.length && lines[i + 1].trim().startsWith('- ')) {
          const keyIndent = line.length - line.trimStart().length;
          const expectedArrayItemIndent = keyIndent + 2;

          const items: string[] = [];
          let j = i + 1;

          while (j < lines.length) {
            const arrayLine = lines[j];
            const arrayTrimmed = arrayLine.trim();
            const lineIndent = arrayLine.length - arrayLine.trimStart().length;

            if (
              arrayTrimmed.startsWith('- ') &&
              lineIndent === expectedArrayItemIndent
            ) {
              items.push(arrayTrimmed.slice(2).trim());
              j++;
            } else if (arrayTrimmed === '') {
              j++;
            } else {
              break;
            }
          }

          result.push(`${' '.repeat(keyIndent)}${key}: [${items.join(', ')}]`);
          i = j;
          foundKey = true;
          break;
        }
    }

    if (!foundKey) {
      result.push(line);
      i++;
    }
  }

  return result.join('\n');
}

/** Ensure descriptions end with `\n` so js-yaml emits proper folded style. */
function normalizeDescriptions(schema: AuroraSchema): void {
  if (schema.description && !schema.description.endsWith('\n')) {
    schema.description += '\n';
  }

  for (const prop of schema.aggregateProperties || []) {
    if (prop.description && !prop.description.endsWith('\n')) {
      prop.description += '\n';
    }
  }
}

/** Restore original description blocks from existing YAML when normalized content matches. */
function restoreOriginalDescriptions(
  newYaml: string,
  existingYaml: string,
  newSchema: AuroraSchema,
  existingSchema: AuroraSchema,
): string {
  let result = newYaml;

  const existingDescriptions = extractDescriptionBlocks(existingYaml);

  if (newSchema.description && existingSchema.description) {
    const newNorm = normalizeText(newSchema.description);
    const existNorm = normalizeText(existingSchema.description);

    if (newNorm === existNorm && existingDescriptions.has('__module__')) {
      const newBlock = extractModuleDescriptionBlock(result);
      const existBlock = existingDescriptions.get('__module__');
      if (newBlock && existBlock) {
        result = result.replace(newBlock, existBlock);
      }
    }
  }

  for (const prop of newSchema.aggregateProperties || []) {
    if (!prop.description) continue;

    const newNorm = normalizeText(prop.description);

    let existingProp = existingSchema.aggregateProperties?.find(
      (p) => p.name === prop.name,
    );

    if (!existingProp?.description) {
      existingProp = existingSchema.aggregateProperties?.find(
        (p) => p.description && normalizeText(p.description) === newNorm,
      );
    }

    if (!existingProp?.description) continue;

    const existNorm = normalizeText(existingProp.description);

    if (newNorm === existNorm && existingDescriptions.has(existingProp.name)) {
      const newBlock = extractPropertyDescriptionBlock(result, prop.name);
      const existBlock = existingDescriptions.get(existingProp.name);
      if (newBlock && existBlock) {
        result = result.replace(newBlock, existBlock);
      }
    }
  }

  return result;
}

function extractDescriptionBlocks(yamlContent: string): Map<string, string> {
  const blocks = new Map<string, string>();
  const lines = yamlContent.split('\n');

  const moduleBlock = extractModuleDescriptionBlock(yamlContent);
  if (moduleBlock) {
    blocks.set('__module__', moduleBlock);
  }

  let currentPropName: null | string = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    const propMatch = line.match(/^\s{2}- name:\s*(.+)$/);
    if (propMatch) {
      currentPropName = propMatch[1].trim();
      continue;
    }

    if (currentPropName && /^\s{4}description:\s*[>|][-+]?\s*$/.test(line)) {
      let block = line + '\n';
      let j = i + 1;

      while (j < lines.length) {
        const contentLine = lines[j];
        if (/^\s{6}/.test(contentLine) || contentLine.trim() === '') {
          block += contentLine + '\n';
          j++;
        } else {
          break;
        }
      }

      block = block.replace(/\n+$/, '\n');
      blocks.set(currentPropName, block);
    }
  }

  return blocks;
}

function extractModuleDescriptionBlock(yamlContent: string): null | string {
  const lines = yamlContent.split('\n');

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (/^description:\s*[>|][-+]?\s*$/.test(line)) {
      let block = line + '\n';
      let j = i + 1;

      while (j < lines.length) {
        const contentLine = lines[j];
        if (/^\s{2}\S/.test(contentLine) && !/^\s{2}-/.test(contentLine)) {
          block += contentLine + '\n';
          j++;
        } else if (contentLine.trim() === '') {
          j++;
        } else {
          break;
        }
      }

      block = block.replace(/\n+$/, '\n');
      return block;
    }
  }

  return null;
}

function extractPropertyDescriptionBlock(
  yamlContent: string,
  propName: string,
): null | string {
  const lines = yamlContent.split('\n');
  let foundProp = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    const propMatch = line.match(/^\s{2}- name:\s*(.+)$/);
    if (propMatch && propMatch[1].trim() === propName) {
      foundProp = true;
      continue;
    }

    if (foundProp && /^\s{2}- name:/.test(line)) {
      return null;
    }

    if (foundProp && /^\s{4}description:\s*[>|][-+]?\s*$/.test(line)) {
      let block = line + '\n';
      let j = i + 1;

      while (j < lines.length) {
        const contentLine = lines[j];
        if (/^\s{6}/.test(contentLine) || contentLine.trim() === '') {
          block += contentLine + '\n';
          j++;
        } else {
          break;
        }
      }

      block = block.replace(/\n+$/, '\n');
      return block;
    }
  }

  return null;
}

function toPascalCase(str: string): string {
  return str
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
}

/**
 * Fields whose EMPTY cell means "remove it", not "no opinion". A cleared
 * checkbox or a blanked name is a deliberate edit, so the YAML must follow —
 * otherwise the sheet can only ever add these keys. Restricted to the columns
 * the push guarantees (`REQUIRED_PROPERTY_COLUMNS`): for the older columns an
 * empty cell has always meant "leave it alone", and widening that now would let
 * a blank cell silently drop a description or a default value.
 */
const CLEARABLE_PROPERTY_FIELDS = new Set<keyof AuroraProperty>([
  'createOnly',
  'indexFields',
  'indexName',
  'readOnly',
  'unsigned',
]);

/**
 * Column -> every property field that column can carry.
 *
 * A column MUST list every field it feeds, or an edit to that cell is parsed and
 * then silently dropped: `mergeProperties` only touches fields some present
 * column names. Two columns carry more than one field — `values` holds enum
 * options AND a decimal's precision/scale, and the length column holds a
 * varchar's `maxLength`, a char's `length` and an array element's `maxLength`
 * (the last one lands inside `arrayOptions`).
 *
 * Keys are the LITERAL header text. The length column is `maxLength/length`; a
 * key of `maxLength` matched no header at all, which is why no length edit ever
 * reached the YAML.
 */
const HEADER_TO_PROPERTY_FIELDS: Record<string, (keyof AuroraProperty)[]> = {
  'arrayOptions.enumOptions': ['arrayOptions'],
  'arrayOptions.maxLength': ['arrayOptions'],
  'arrayOptions.type': ['arrayOptions'],
  autoIncrement: ['autoIncrement'],
  createOnly: ['createOnly'],
  decimals: ['decimals'],
  defaultValue: ['defaultValue'],
  description: ['description'],
  enumOptions: ['enumOptions'],
  example: ['example'],
  index: ['index'],
  indexFields: ['indexFields'],
  indexName: ['indexName'],
  indexUsing: ['indexUsing'],
  isI18n: ['isI18n'],
  length: ['maxLength', 'length', 'arrayOptions', 'decimals'],
  // Old name of the `length` column, kept so a pull still works on a sheet the
  // push has not renamed yet.
  'maxLength/length': ['maxLength', 'length', 'arrayOptions', 'decimals'],
  name: ['name'],
  nullable: ['nullable'],
  primaryKey: ['primaryKey'],
  // Column header stays `readonly`; the property field is the canonical `readOnly`.
  readonly: ['readOnly'],
  'rel.aggregateName': ['relationship'],
  'rel.avoidConstraint': ['relationship'],
  'rel.field': ['relationship'],
  'rel.key': ['relationship'],
  'rel.modulePath': ['relationship'],
  'rel.singularName': ['relationship'],
  'rel.type': ['relationship'],
  relationship: ['relationship'],
  subtype: ['arrayOptions'],
  type: ['type'],
  unsigned: ['unsigned'],
  values: ['enumOptions', 'decimals'],
  'widget.type': ['widget'],
};

function normalizeText(text: string | undefined): string {
  if (!text) return '';
  return text.replaceAll(/\s+/g, ' ').trim();
}

function mappingKeyText(key: { kind: string; value?: unknown }): string {
  return key.kind === 'scalar' ? String(key.value) : '';
}

export function normalizeYamlForComparison(content: string): string {
  try {
    const parsed = jsYaml.load(content);
    return jsYaml.dump(parsed, {
      indent: 2,
      lineWidth: -1,
      noRefs: true,
      // Same order as the deprecated `sortKeys: true`: code-unit comparison of
      // the stringified key, non-scalar keys sorting as ''. NOT `localeCompare`.
      transform(documents) {
        jsYaml.visit(documents, (node) => {
          if (node.kind !== 'mapping') return;
          node.items.sort((a, b) => {
            const x = mappingKeyText(a.key);
            const y = mappingKeyText(b.key);
            if (x < y) return -1;
            return x > y ? 1 : 0;
          });
        });
      },
    });
  } catch {
    return content;
  }
}

function normalizeDefaultValue(val: unknown): string {
  if (val === undefined || val === null) return '';
  if (Array.isArray(val)) {
    return val.map(String).join(',').toUpperCase();
  }

  if (typeof val === 'boolean') {
    return val ? 'TRUE' : 'FALSE';
  }

  return String(val).toUpperCase().trim();
}

function areDefaultValuesEquivalent(
  existing: unknown,
  fromSheet: unknown,
): boolean {
  return normalizeDefaultValue(existing) === normalizeDefaultValue(fromSheet);
}

/** Merge a YAML property with the same property pulled from the sheet, honoring sheet-controlled fields. */
/**
 * Fold one sheet row over the property as it stands in the YAML. Only the fields
 * the sheet actually carries a column for are up for change — a key with no
 * column keeps its YAML value, because the sheet says nothing about it.
 */
export function mergeProperties(
  existing: AuroraProperty,
  fromSheet: AuroraProperty,
  headers: string[],
): AuroraProperty {
  const merged: AuroraProperty = { ...existing };

  const sheetControlledFields = new Set<keyof AuroraProperty>();
  for (const header of headers) {
    for (const field of HEADER_TO_PROPERTY_FIELDS[header] ?? []) {
      sheetControlledFields.add(field);
    }
  }

  for (const field of sheetControlledFields) {
    switch (field) {
    case 'arrayOptions': {
      if (fromSheet.arrayOptions) {
        merged.arrayOptions = fromSheet.arrayOptions;
      } else if (
        headers.includes('subtype') ||
        headers.includes('arrayOptions.type')
      ) {
        delete merged.arrayOptions;
      }
    
    break;
    }

    case 'defaultValue': {
      if (
        existing.defaultValue !== undefined &&
        fromSheet.defaultValue !== undefined
      ) {
        merged.defaultValue = areDefaultValuesEquivalent(
            existing.defaultValue,
            fromSheet.defaultValue,
          ) ? existing.defaultValue : fromSheet.defaultValue;
      } else if (fromSheet.defaultValue !== undefined) {
        merged.defaultValue = fromSheet.defaultValue;
      }
    
    break;
    }

    case 'description': {
      const existingNorm = normalizeText(existing.description);
      const sheetNorm = normalizeText(fromSheet.description);
      if (existingNorm === sheetNorm && existing.description) {
        merged.description = existing.description;
      } else if (fromSheet.description) {
        merged.description = fromSheet.description;
      }
    
    break;
    }

    case 'relationship': {
      if (fromSheet.relationship) {
        merged.relationship = existing.relationship ? {
            ...existing.relationship,
            ...Object.fromEntries(
              Object.entries(fromSheet.relationship).filter(
                ([, v]) => v !== undefined && v !== null && v !== '',
              ),
            ),
          } : fromSheet.relationship;
      } else if ((
        headers.includes('relationship') ||
        headers.includes('rel.type')
      ) && !existing.relationship) {
          delete merged.relationship;
        }
    
    break;
    }

    case 'widget': {
      // Fold, never replace: 31 properties carry a widget whose only key is
      // `span`, a layout hint with no column. An empty cell drops the TYPE and
      // leaves the rest; a widget left with nothing goes away entirely.
      const sheetType = fromSheet.widget?.type;
      const widget = { ...existing.widget };

      if (sheetType) {
        widget.type = sheetType;
      } else {
        delete widget.type;
      }

      if (Object.keys(widget).length > 0) {
        merged.widget = widget;
      } else {
        delete merged.widget;
      }

      break;
    }

    default: {
      const sheetValue = fromSheet[field];
      if (sheetValue === undefined) {
        if (CLEARABLE_PROPERTY_FIELDS.has(field)) delete merged[field];
      } else {
        (merged as unknown as Record<string, unknown>)[field] = sheetValue;
      }
    }
    }
  }

  return merged;
}

function parsePivotSection(
  rows: string[][],
  startIdx: number,
): { endIdx: number; pivot: AuroraPivot | null } {
  const pivotName = extractPivotNameFromSeparator(rows[startIdx]);
  if (!pivotName) return { endIdx: startIdx + 1, pivot: null };

  let i = startIdx + 1;
  const metadataRows: string[][] = [];
  let headerIdx = -1;

  while (i < rows.length) {
    const row = rows[i];

    if (row[0] === 'name' && row[1] === 'type') {
      headerIdx = i;
      break;
    }

    if (row[0]?.trim() && !isPivotSeparator(row)) {
      metadataRows.push(row);
    }

    i++;
  }

  if (headerIdx === -1) return { endIdx: i, pivot: null };

  const metadata = parsePivotMetadataRows(metadataRows);

  const pivotProperties: AuroraProperty[] = [];
  const headers = rows[headerIdx] as (keyof SheetPropertyRow)[];
  i = headerIdx + 1;

  while (i < rows.length) {
    const row = rows[i];

    if (isPivotSeparator(row) || (!row[0]?.trim() && !row[1]?.trim())) {
      break;
    }

    if (row[0]?.trim()) {
      const propObj: Record<string, string> = {};
      for (const [j, header] of headers.entries()) {
        propObj[header] = row[j] || '';
      }

      pivotProperties.push(
        sheetRowToProperty(propObj as unknown as SheetPropertyRow),
      );
    }

    i++;
  }

  const pivot: AuroraPivot = {
    aggregateName: metadata.aggregateName || '',
    aggregateProperties: pivotProperties,
    boundedContextName: metadata.boundedContextName || '',
    hasAuditing: metadata.hasAuditing,
    hasOAuth: metadata.hasOAuth,
    hasTenant: metadata.hasTenant,
    moduleName: metadata.moduleName || pivotName,
    moduleNames: metadata.moduleNames || '',
  };

  return { endIdx: i, pivot };
}

/**
 * Merge parsed pivot rows back into the matching many-to-many `relationship.pivot`.
 *
 * Returns the SET OF INDICES (into `properties`) whose `relationship.pivot` was
 * assigned by THIS call — i.e. a pivot newly attached from the sheet, never one
 * an existing YAML already carried (the outer `!prop.relationship.pivot` guard
 * skips those entirely). The caller (`readModuleSheet`) uses this set to know
 * which pivots have no real on-disk `excludedOperations` to validate against yet.
 */
function mergePivotsIntoProperties(
  properties: AuroraProperty[],
  pivots: Map<string, AuroraPivot>,
): Set<number> {
  const newlyAttachedIndices = new Set<number>();

  for (const [index, prop] of properties.entries()) {
    if (
      prop.relationship?.type === 'many-to-many' &&
      !prop.relationship.pivot
    ) {
      const possiblePivotNames = [
        `${prop.name}-${prop.relationship.aggregateName?.toLowerCase()}`,
        `${prop.relationship.aggregateName?.toLowerCase()}-${prop.name}`,
      ];

      for (const pivotName of possiblePivotNames) {
        const pivot = pivots.get(pivotName);
        if (pivot) {
          prop.relationship.pivot = pivot;
          newlyAttachedIndices.add(index);
          break;
        }
      }

      for (const [, pivot] of pivots) {
        if (
          pivot.aggregateProperties?.some(
            (p) =>
              p.relationship?.modulePath === prop.relationship?.modulePath,
          )
        ) {
          prop.relationship.pivot = pivot;
          newlyAttachedIndices.add(index);
          break;
        }
      }
    }
  }

  return newlyAttachedIndices;
}

function createBackup(
  backupsPath: string,
  blueprintPath: string,
  boundedContextName: string,
): null | string {
  const timestamp = new Date().toISOString().replaceAll(/[:.]/g, '-');
  const backupDir = join(backupsPath, boundedContextName, timestamp);
  const sourcePath = join(blueprintPath, boundedContextName);

  if (existsSync(sourcePath)) {
    mkdirSync(backupDir, { recursive: true });
    cpSync(sourcePath, backupDir, { recursive: true });
    return backupDir;
  }

  return null;
}

/** List module-sheet names in the spreadsheet (excludes DATA / MODULES / TEMPLATE). */
export async function listModulesInSheet(
  sheetsApi: sheets_v4.Sheets,
  spreadsheetId: string,
): Promise<string[]> {
  const spreadsheet = await sheetsApi.spreadsheets.get({ spreadsheetId });

  return (spreadsheet.data.sheets || [])
    .map((s) => s.properties?.title)
    .filter(
      (title): title is string =>
        typeof title === 'string' && !EXCLUDED_SHEETS.has(title),
    );
}
