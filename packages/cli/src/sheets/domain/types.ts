/** Aurora YAML schema types — wire format for the Sheets sync. */

import type { ReferentialAction } from '../../generator/domain/config.ts';
import type { ExcludedLayer, ExcludedOperationEntry } from '../../generator/domain/excluded-operations.ts';

export interface AuroraRelationship {
  aggregateName: string;
  avoidConstraint?: boolean;
  field?: string;
  key?: string;
  modulePath: string;
  onDelete?: ReferentialAction;
  onUpdate?: ReferentialAction;
  pivot?: AuroraPivot;
  singularName?: string;
  traversableInTenantScope?: boolean;
  type: 'many-to-many' | 'many-to-one' | 'one-to-many' | 'one-to-one';
}

/**
 * The sheet has one checkbox column (`Has Auditing`) mapped to `isActive`; the lists live only
 * in the YAML and are kept by a pull.
 */
export interface AuroraAuditing {
  excludedFields?: string[];
  isActive: boolean;
  maskedFields?: string[];
}

export interface AuroraPivot {
  aggregateName: string;
  aggregateProperties: AuroraProperty[];
  auditing?: AuroraAuditing;
  boundedContextName: string;
  excludedOperations?: ExcludedOperationEntry[];
  hasOAuth?: boolean;
  hasTenant?: boolean;
  moduleName: string;
  moduleNames: string;
}

export interface AuroraArrayOptions {
  enumOptions?: string[];
  maxLength?: number;
  type: string;
}

/**
 * UI widget for a property. Only `type` has a column in the sheet; the layout
 * keys live in the YAML alone — 31 properties carry a widget with no `type` at
 * all, just a `span`. The full shape is `widgetDefinition` in aurora-2.0.json;
 * keys absent here still survive a merge, because the object is spread whole.
 */
export interface AuroraWidget {
  isDetailHidden?: boolean;
  span?: number;
  type?: string;
}

export interface AuroraProperty {
  arrayOptions?: AuroraArrayOptions;
  autoIncrement?: boolean;
  /** Client instantiates once, at creation — never after (add-create-only-property-semantics). */
  createOnly?: boolean;
  decimals?: [number, number];
  defaultValue?: unknown;
  description?: string;
  enumOptions?: string[];
  example?: unknown;
  index?: string;
  /** Composite index columns when this property owns a multi-column index. */
  indexFields?: string[];
  indexName?: string;
  indexUsing?: string;
  isI18n?: boolean;
  length?: number;
  maxLength?: number;
  name: string;
  nullable?: boolean;
  primaryKey?: boolean;
  /** Canonical spelling (add-create-only-property-semantics). The sheet column keeps its existing header, `readonly`. */
  readOnly?: boolean;
  relationship?: AuroraRelationship;
  type: string;
  /** Integer-only: unsigned column when true. */
  unsigned?: boolean;
  widget?: AuroraWidget;
}

export interface AuroraFront {
  /**
   * Grammatical gender of the module's singular noun, used by the code
   * generator when composing gendered translation strings (e.g. Spanish
   * "Nueva etiqueta" vs "Nuevo permiso"). The global i18n JSON exposes
   * variants under `F`/`M` keys (e.g. `"New": { "F": "Nueva", "M": "Nuevo" }`);
   * this field tells the generator which variant to pick.
   *
   * Applies only to languages with grammatical gender; languages without
   * it (English, Turkish, etc.) ignore this field.
   */
  gender?: 'feminine' | 'masculine';
  outlineIcon?: string;
  solidIcon?: string;
}

export interface AuroraAdditionalApi {
  excludedLayers?: ExcludedLayer[];
  httpMethod: string;
  path: string;
  resolverType: string;
}

export interface AuroraSchema {
  additionalApis?: AuroraAdditionalApi[];
  aggregateName: string;
  aggregateProperties: AuroraProperty[];
  auditing?: AuroraAuditing;
  boundedContextName: string;
  description?: string;
  excludedFiles?: string[];
  excludedOperations?: ExcludedOperationEntry[];
  front?: AuroraFront;
  hasOAuth?: boolean;
  hasTenant?: boolean;
  moduleName: string;
  moduleNames: string;
  version: string;
}

export interface SheetPropertyRow {
  'arrayOptions.enumOptions': string;
  'arrayOptions.maxLength': string;
  'arrayOptions.type': string;
  autoIncrement: string;
  createOnly: string;
  decimals: string;
  defaultValue: string;
  description: string;
  enumOptions: string;
  example: string;
  index: string;
  indexFields: string;
  indexName: string;
  indexUsing: string;
  isI18n: string;
  length: string;
  /** Old name of the `length` column. COMPAT: removed with `RENAMED_PROPERTY_COLUMNS`. */
  'maxLength/length': string;
  name: string;
  nullable: string;
  primaryKey: string;
  readonly: string;
  'rel.aggregateName': string;
  'rel.avoidConstraint': string;
  'rel.field': string;
  'rel.key': string;
  'rel.modulePath': string;
  'rel.singularName': string;
  'rel.type': string;
  relationship: string;
  subtype: string;
  type: string;
  unsigned: string;
  values: string;
  'widget.type': string;
}

export interface SheetMetadata {
  aggregateName: string;
  boundedContextName: string;
  description: string;
  hasAuditing: string;
  hasOAuth: string;
  hasTenant: string;
  moduleName: string;
  moduleNames: string;
  outlineIcon: string;
  solidIcon: string;
  version: string;
}

/** Dynamic index row — headers are read from the spreadsheet. */
export type SheetIndexRow = Record<string, string>;

export interface SheetPivotData {
  metadata: {
    aggregateName: string;
    boundedContextName: string;
    hasAuditing: string;
    hasOAuth: string;
    hasTenant: string;
    moduleName: string;
    moduleNames: string;
  };
  pivotName: string;
  properties: SheetPropertyRow[];
}

export interface ModuleSheetData {
  metadata: SheetMetadata;
  pivots: SheetPivotData[];
  properties: SheetPropertyRow[];
}

export const PROPERTY_HEADERS: (keyof SheetPropertyRow)[] = [
  'name',
  'type',
  'subtype',
  'length',
  'values',
  'defaultValue',
  'nullable',
  'unsigned',
  'autoIncrement',
  'readonly',
  'createOnly',
  'index',
  'indexUsing',
  'indexName',
  'indexFields',
  'rel.type',
  'rel.aggregateName',
  'rel.field',
  'rel.modulePath',
  'rel.singularName',
  'rel.key',
  'isI18n',
  'widget.type',
  'example',
  'description',
];

export const METADATA_LABELS = [
  'Module Name',
  'Module Names (plural)',
  'Aggregate Name',
  'Bounded Context',
  'Version',
  'Has OAuth',
  'Has Tenant',
  'Has Auditing',
  'Description',
  'Solid Icon',
  'Outline Icon',
];

/** Header \u2192 schema path remap for special cases. Headers use `:` as nested-path separator. */
export const HEADER_TO_SCHEMA_MAP: Record<string, string> = {
  hasAuth: 'hasOAuth',
};

export function getSchemaPath(header: string): string {
  return HEADER_TO_SCHEMA_MAP[header] || header;
}

/**
 * 1-based column count -> A1 column letter (28 becomes "AB"). The grid outgrew a
 * single letter when the property sheet passed 26 columns: the previous
 * `String.fromCodePoint(64 + count)` returned a punctuation character for 28,
 * and a range built from it is not a range the Sheets API accepts.
 */
export function toA1Column(count: number): string {
  let letters = '';
  let remaining = count;

  while (remaining > 0) {
    const remainder = (remaining - 1) % 26;
    letters = String.fromCodePoint(65 + remainder) + letters;
    remaining = Math.trunc((remaining - 1) / 26);
  }

  return letters;
}

/**
 * Columns renamed in place: old header text -> new header text.
 *
 * A rename is NOT a retirement. The column keeps its position, its width and its
 * formatting, and only the header cell is rewritten — so `length` stays where
 * `maxLength/length` was instead of reappearing at the far right.
 *
 * `maxLength/length` named three different things at once, and the map that
 * feeds the pull keyed it as plain `maxLength`, which matched no header. `length`
 * says what the column holds: the length of the value, whatever the type — a
 * varchar's `maxLength`, a char's `length`, an array element's `maxLength`.
 *
 * COMPAT: remove when row 1 of no module sheet has one of these old names, in the spreadsheets that
 * `sheets.bounded_contexts` of each `aurora.yaml` declares. A sheet that no push has renamed yet.
 */
export const RENAMED_PROPERTY_COLUMNS: Record<string, string> = {
  'maxLength/length': 'length',
  // The short form wins: `N:1` reads at a glance where `many-to-one` does not,
  // and one column for the relation type beats two saying the same thing. The
  // column that used to hold the long form under this name is deleted, and the
  // pull converts either form (`sheetToRelationshipType` passes the long one
  // through), so a sheet mid-migration keeps working.
  relationship: 'rel.type',
  // Never part of the contract: a column added to the sheets by hand. Under its
  // new name it carries a real YAML key, so it stops arriving blank.
  webComponent: 'widget.type',
};

export interface HeaderRename {
  /** Index of the column being renamed. */
  column: number;
  from: string;
  /** Index of the column already holding `to`, or -1. It must be deleted first. */
  takenBy: number;
  to: string;
}

/**
 * Where a sheet still carries an old header name, with the name it becomes.
 *
 * A rename CLAIMS its target name: if another column already answers to it, that
 * column is reported in `takenBy` so the caller deletes it before renaming.
 * Without that the sheet would end up with two columns of the same name, and
 * every lookup by header would silently pick whichever came first.
 */
export function renamedHeaders(headers: string[]): HeaderRename[] {
  const renames: HeaderRename[] = [];

  for (const [column, header] of headers.entries()) {
    const to = RENAMED_PROPERTY_COLUMNS[header];
    if (!to) continue;

    renames.push({
      column,
      from: header,
      takenBy: headers.indexOf(to),
      to,
    });
  }

  return renames;
}

/**
 * Columns retired from the sheet, deleted from row 1 on the next push.
 *
 * The sheet is a DATABASE view, not a form: each of these either duplicated a
 * key another column already carries in both directions, or holds a key the
 * YAML owns alone.
 *
 * - `primaryKey` — the YAML owns it; no column, so the pull leaves it alone
 * - `decimals` — `values` carries precision and scale (`10, 2`)
 * - `enumOptions` — `values` carries the options
 * - `arrayOptions.type` — `subtype` carries the element type
 * - `arrayOptions.enumOptions` — `subtype: enum` plus `values` carry the options
 * - `arrayOptions.maxLength` — `maxLength/length` carries it when `type: array`
 * - `rel.avoidConstraint` — the YAML owns it
 *
 * `diff-engine.ts` is blind to the two the sheet can no longer state, or every
 * one of them would read as a permanent difference.
 *
 * COMPAT: remove when row 1 of no module sheet has one of these columns, in the spreadsheets that
 * `sheets.bounded_contexts` of each `aurora.yaml` declares. A sheet that no push has cleaned yet.
 */
export const REMOVED_PROPERTY_COLUMNS: readonly string[] = [
  'primaryKey',
  'decimals',
  'enumOptions',
  'arrayOptions.type',
  'arrayOptions.enumOptions',
  'arrayOptions.maxLength',
  'rel.avoidConstraint',
  // The hyperlink to the related module's sheet. `rel.modulePath` and
  // `rel.aggregateName` already name that module; this column only made it
  // clickable, and with it goes the cross-sheet link machinery.
  'master',
  // Never part of the contract: columns added to the sheets by hand. The push
  // blanked their cells on every run anyway, having nothing to write there.
  'observations',
  'label',
];

/**
 * Where the retired columns sit in a sheet's row 1, HIGHEST INDEX FIRST.
 *
 * Deleting a column shifts every column to its right, so a caller that walks
 * this list in order deletes exactly the intended ones. Ascending order would
 * delete the wrong column from the second deletion onwards.
 */
export function retiredHeaderIndexes(headers: string[]): number[] {
  const retired = new Set<string>(REMOVED_PROPERTY_COLUMNS);

  return headers
    .map((header, index) => (retired.has(header) ? index : -1))
    .filter((index) => index !== -1)
    .reverse();
}

/**
 * Columns the push guarantees on every sheet. NOT `PROPERTY_HEADERS`: a column
 * whose key another column also states does not belong here, or appending one on
 * top of the other would duplicate a single YAML key. Every column here is the
 * ONLY carrier of its key, so a sheet without it cannot show the key at all —
 * `values` and `subtype` included, now that `enumOptions`, `decimals` and
 * `arrayOptions.type` are retired (see `REMOVED_PROPERTY_COLUMNS`).
 *
 * Add a column here when a new YAML key must reach every existing sheet.
 */
export const REQUIRED_PROPERTY_COLUMNS: readonly string[] = [
  'readonly',
  'createOnly',
  'unsigned',
  'indexName',
  'indexFields',
  'values',
  'subtype',
  'length',
  'widget.type',
];

/**
 * A sheet's own row 1 is what the push writes into, not `PROPERTY_HEADERS` — so a
 * column absent from row 1 makes its YAML key invisible, whatever the
 * transformer emits. This APPENDS the required columns a sheet lacks and never
 * reorders or removes what is already there: a live sheet carries columns of its
 * own plus the users' filters and formatting, and shifting a column breaks both.
 *
 * Presence is EXACT-match, deliberately. Every consumer resolves a header by its
 * literal string (`propRow[header]` on push, `HEADER_TO_PROPERTY_FIELD[header]`
 * on pull), so a near-miss like ' Readonly ' names a column nothing can read.
 * Accepting it as present would leave the key invisible AND let the push blank
 * the cell on every run; adding the canonical column beside it does neither.
 */
export function mergeRequiredHeaders(existing: string[]): string[] {
  const present = new Set(existing);
  const missing = REQUIRED_PROPERTY_COLUMNS.filter(
    (header) => !present.has(header),
  );
  return [...existing, ...missing];
}

/**
 * The headers this sheet actually speaks for, given its data.
 *
 * A required column that is empty in every row is NOT the user clearing those
 * keys — it is a column that no push has filled yet, typically added to row 1 by
 * hand. Since an empty cell in a required column means "remove the key" (see
 * `CLEARABLE_PROPERTY_FIELDS` in `sheet-to-yaml.ts`), treating such a column as
 * sheet-controlled would silently delete every `indexName`, `readonly`,
 * `unsigned` and `indexFields` in the module's YAML on the first pull.
 *
 * The cost of this guard: the LAST value in a module cannot be cleared from the
 * sheet, because clearing it empties the column. Removing it from the YAML is
 * then the way. Protecting the keys is worth that.
 */
export function sheetControlledHeaders(
  headers: string[],
  rows: string[][],
): string[] {
  const required = new Set<string>(REQUIRED_PROPERTY_COLUMNS);

  return headers.filter((header, column) => {
    if (!required.has(header)) return true;
    return rows.some((row) => Boolean(row[column]?.trim()));
  });
}

/**
 * Width in pixels per column, and the fallback for a column the sheet added on
 * its own. Sized for what the column HOLDS: a checkmark needs no room, an index
 * name or a description needs plenty. Google defaults every column to 100, which
 * truncates the long ones and wastes half the screen on the flags.
 */
const COLUMN_WIDTHS: Record<string, number> = {
  autoIncrement: 110,
  createOnly: 95,
  defaultValue: 130,
  description: 520,
  example: 130,
  index: 90,
  indexFields: 160,
  indexName: 220,
  indexUsing: 100,
  isI18n: 75,
  length: 80,
  name: 190,
  nullable: 80,
  readonly: 85,
  'rel.aggregateName': 170,
  'rel.field': 120,
  'rel.key': 75,
  'rel.modulePath': 200,
  'rel.singularName': 150,
  'rel.type': 125,
  subtype: 100,
  type: 110,
  unsigned: 90,
  values: 220,
  'widget.type': 150,
};

const DEFAULT_COLUMN_WIDTH = 120;

export function columnWidth(header: string): number {
  return COLUMN_WIDTHS[header] ?? DEFAULT_COLUMN_WIDTH;
}

export interface ColumnMove {
  /** Index the column sits at when the move is issued. */
  from: number;
  /** Index it must end up at. */
  to: number;
}

/**
 * Moves that turn `current` into `desired`, one column at a time.
 *
 * A column `desired` does not name keeps its relative position AFTER the named
 * ones: it belongs to whoever added it, and dropping or interleaving it would be
 * rude. Each move is expressed against the order left by the previous move, so a
 * caller must apply them in sequence — see `applyMoves`.
 */
export function columnMoves(
  current: string[],
  desired: string[],
): ColumnMove[] {
  const moves: ColumnMove[] = [];
  const working = [...current];
  const target = desired.filter((header) => working.includes(header));

  for (const [to, header] of target.entries()) {
    const from = working.indexOf(header);
    if (from === to) continue;

    moves.push({ from, to });
    working.splice(to, 0, ...working.splice(from, 1));
  }

  return moves;
}

/** Replay a move list. Mirrors what the Sheets grid does, for tests and checks. */
export function applyMoves(headers: string[], moves: ColumnMove[]): string[] {
  const working = [...headers];

  for (const { from, to } of moves) {
    working.splice(to, 0, ...working.splice(from, 1));
  }

  return working;
}

// Checkmark used as boolean TRUE in the spreadsheet (CHAR 9989).
export const CHECKMARK = '\u2713';

/** Parse a boolean cell. Accepts both 'TRUE' (case-insensitive) and the checkmark character. */
export function parseBooleanValue(value: string | undefined): boolean {
  if (!value) return false;
  const normalized = value.trim().toUpperCase();
  return normalized === 'TRUE' || value.trim() === CHECKMARK;
}
