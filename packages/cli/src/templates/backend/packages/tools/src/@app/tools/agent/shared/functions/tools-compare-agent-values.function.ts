import type { ToolsAgentComparator, ToolsAgentDefinition } from '@bridges/tools/agent/index.js';
import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';

export type ToolsAgentValueComparators = ToolsAgentDefinition<unknown, unknown>['comparators'];

/** Where a value is, inside the expected values. */
export type ToolsAgentValueLocation = (string | number)[];

export type ToolsAgentValueDifference = {
  /** Names the difference for a person: `header.total`, `header[invoiceDate].value`. */
  fieldPath: string;
  answeredValue: unknown;
  finalValue: unknown;
} & (
  | { kind: 'value' | 'missingItem'; location: ToolsAgentValueLocation }
  /** `location` is the list, and `placeholder` what identifies the item without its values. */
  | { kind: 'extraItem'; location: ToolsAgentValueLocation; placeholder: Record<string, unknown> }
);

export interface ToolsAgentValueComparison {
  /**
   * Hit or miss per row: a top-level field, plus a row per key of a top-level keyed list. Which
   * rows exist depends only on the expected values, so every answer to a case has the same ones.
   */
  hits: Record<string, boolean>;
  differences: ToolsAgentValueDifference[];
}

interface Position {
  /** The path as the definition names it: `lines[].fields[].value`. */
  shape: string;
  path: string;
  location: ToolsAgentValueLocation;
  row: string;
  /** An ancestor already differs: every row below is a miss, and nothing more is listed. */
  isMissed: boolean;
}

// The column of a correction that holds the path.
const MAX_PATH_LENGTH = 255;

/**
 * Compares an answer with the values expected from it, which may be partial: a field that is not
 * expected is not compared, at any depth. A list is expected whole.
 */
export function toolsCompareAgentValues({
  expected,
  actual,
  comparators,
}: {
  expected: unknown;
  actual: unknown;
  comparators: ToolsAgentValueComparators;
}): ToolsAgentValueComparison {
  const result: ToolsAgentValueComparison = { hits: {}, differences: [] };

  for (const [name, value] of Object.entries(asMap(expected) ?? {})) {
    if (value === undefined) continue;
    compareNode(value, own(actual, name), comparators, result, {
      shape: name,
      path: name,
      location: [name],
      row: name,
      isMissed: false,
    });
  }

  return result;
}

function compareNode(
  expected: unknown,
  actual: unknown,
  comparators: ToolsAgentValueComparators,
  result: ToolsAgentValueComparison,
  at: Position,
): void {
  const comparator = own(comparators.fields, at.shape) as ToolsAgentComparator | undefined;

  if (!comparator && Array.isArray(expected)) {
    compareList(expected, actual, comparators, result, at);
    return;
  }

  const members = comparator ? null : asMap(expected);
  if (members) {
    let { isMissed } = at;
    if (!isMissed && !asMap(actual)) {
      addDifference(result, at, expected, actual);
      isMissed = true;
    }
    for (const [name, value] of Object.entries(members)) {
      if (value === undefined) continue;
      compareNode(value, own(actual, name), comparators, result, {
        shape: `${at.shape}.${name}`,
        path: `${at.path}.${name}`,
        location: [...at.location, name],
        row: at.row,
        isMissed,
      });
    }
    return;
  }

  if (comparator?.compare === 'none') return;

  const isHit = !at.isMissed && isEqual(expected, actual, comparator);
  mark(result, at.row, isHit);
  if (!isHit && !at.isMissed) addDifference(result, at, expected, actual);
}

function compareList(
  expected: unknown[],
  actual: unknown,
  comparators: ToolsAgentValueComparators,
  result: ToolsAgentValueComparison,
  at: Position,
): void {
  mark(result, at.row, !at.isMissed);
  let { isMissed } = at;
  if (!isMissed && !Array.isArray(actual)) {
    addDifference(result, at, expected, actual);
    mark(result, at.row, false);
    isMissed = true;
  }

  const answered = Array.isArray(actual) ? actual : [];
  const keys = own(comparators.listKeys, at.shape) as string[] | undefined;
  const keyOf = (item: unknown) => keys!.map((key) => String(own(item, key) ?? null)).join(', ');
  const matches = keys
    ? matchByKey(expected, answered, keyOf, (left, right) => {
        const probe: ToolsAgentValueComparison = { hits: {}, differences: [] };
        compareNode(left, right, comparators, probe, {
          ...at,
          shape: `${at.shape}[]`,
          isMissed: false,
        });
        return probe.differences.length === 0;
      })
    : expected.map((_item, index) => (index < answered.length ? index : undefined));

  const hasRowPerKey = keys !== undefined && isRowPerKey(at.shape, comparators);
  const seen = new Map<string, number>();
  const nameOf = (item: unknown, index: number): string => {
    if (!keys) return `[${index}]`;
    const key = keyOf(item);
    const occurrence = (seen.get(key) ?? 0) + 1;
    seen.set(key, occurrence);
    return occurrence === 1 ? `[${key}]` : `[${key}]#${occurrence}`;
  };

  expected.forEach((item, index) => {
    const match = matches[index];
    const position: Position = {
      shape: `${at.shape}[]`,
      path: `${at.path}${nameOf(item, index)}`,
      location: [...at.location, index],
      row: hasRowPerKey ? `${at.shape}[${keyOf(item)}]` : at.row,
      isMissed,
    };
    if (hasRowPerKey) mark(result, position.row, !isMissed);

    if (match === undefined && !isMissed) {
      mark(result, at.row, false);
      mark(result, position.row, false);
      addDifference(result, position, item, null, 'missingItem');
      position.isMissed = true;
    }
    compareNode(
      item,
      match === undefined ? undefined : answered[match],
      comparators,
      result,
      position,
    );
  });

  if (isMissed) return;
  const used = new Set(matches);
  answered.forEach((item, index) => {
    if (used.has(index)) return;
    mark(result, at.row, false);
    result.differences.push({
      kind: 'extraItem',
      fieldPath: shorten(`${at.path}${nameOf(item, index)}`),
      answeredValue: item,
      finalValue: null,
      location: at.location,
      placeholder: Object.fromEntries((keys ?? []).map((key) => [key, own(item, key)])),
    });
  });
}

/** For each expected item, the index of the answered one with its key, or undefined. */
function matchByKey(
  expected: unknown[],
  answered: unknown[],
  keyOf: (item: unknown) => string,
  isSame: (expected: unknown, answered: unknown) => boolean,
): (number | undefined)[] {
  const matches: (number | undefined)[] = expected.map(() => undefined);
  const free = new Set(answered.keys());
  // Equal items first, so that the order of two items with one key does not make a difference.
  for (const isAccepted of [isSame, () => true]) {
    expected.forEach((item, index) => {
      if (matches[index] !== undefined) return;
      const key = keyOf(item);
      const found = [...free].find(
        (other) => keyOf(answered[other]) === key && isAccepted(item, answered[other]),
      );
      if (found === undefined) return;
      matches[index] = found;
      free.delete(found);
    });
  }

  return matches;
}

/**
 * The rows a person can act on: the keys of a top-level list, or the keys of a list inside its
 * items. In that case the outer keys only tell the items of one answer apart, such as a line
 * number, so the inner key is counted over all of them.
 */
function isRowPerKey(shape: string, { listKeys }: ToolsAgentValueComparators): boolean {
  if (/^\w+\[\]\.\w+$/.test(shape)) return true;

  return (
    /^\w+$/.test(shape) && !Object.keys(listKeys).some((path) => path.startsWith(`${shape}[]`))
  );
}

function mark({ hits }: ToolsAgentValueComparison, row: string, isHit: boolean): void {
  hits[row] = (Object.hasOwn(hits, row) ? hits[row] : true) && isHit;
}

function addDifference(
  result: ToolsAgentValueComparison,
  { path, location }: Position,
  expected: unknown,
  actual: unknown,
  kind: 'value' | 'missingItem' = 'value',
): void {
  result.differences.push({
    kind,
    location,
    fieldPath: shorten(path),
    answeredValue: actual ?? null,
    finalValue: expected,
  });
}

// The hash keeps two long paths apart.
function shorten(path: string): string {
  if (path.length <= MAX_PATH_LENGTH) return path;
  const hash = createHash('sha256').update(path).digest('hex').slice(0, 16);

  return `${path.slice(0, MAX_PATH_LENGTH - hash.length - 1)}~${hash}`;
}

/** A field expected as null is answered by null or by nothing. */
function isEqual(expected: unknown, actual: unknown, comparator?: ToolsAgentComparator): boolean {
  if (expected === null) return actual === null || actual === undefined;
  if (actual === null || actual === undefined) return false;

  switch (comparator?.compare) {
    case 'number': {
      if (typeof expected !== 'number' || typeof actual !== 'number') break;
      // The noise of binary fractions, such as 0.1 + 0.2, is not a difference.
      const noise = Math.max(1, Math.abs(expected), Math.abs(actual)) * Number.EPSILON * 4;
      return Math.abs(expected - actual) <= (comparator.tolerance ?? 0) + noise;
    }
    case 'date': {
      return eachEqual(
        expected,
        actual,
        (left, right) => normalizedDay(left) === normalizedDay(right),
      );
    }
    case 'text': {
      return eachEqual(
        expected,
        actual,
        (left, right) => normalizedText(left) === normalizedText(right),
      );
    }
    case 'containsAll': {
      if (!Array.isArray(expected) || !Array.isArray(actual)) break;
      return expected.every((item) => actual.some((other) => isDeepStrictEqual(item, other)));
    }
  }

  return isDeepStrictEqual(expected, actual);
}

/** Applies a text comparison to a text, or item by item to a list of a union field. */
function eachEqual(
  expected: unknown,
  actual: unknown,
  isSame: (expected: string, actual: string) => boolean,
): boolean {
  if (typeof expected === 'string' && typeof actual === 'string') return isSame(expected, actual);
  if (Array.isArray(expected) && Array.isArray(actual)) {
    return (
      expected.length === actual.length &&
      expected.every((item, index) => eachEqual(item, actual[index], isSame))
    );
  }

  return isDeepStrictEqual(expected, actual);
}

function normalizedText(value: string): string {
  return value.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
}

/** The day of a date written year first or day first, as written; any other text as a text. */
function normalizedDay(value: string): string {
  const text = value.trim();
  const yearFirst = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T ].*)?$/.exec(text);
  const dayFirst = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})(?:[T ].*)?$/.exec(text);
  if (!yearFirst && !dayFirst) return normalizedText(text);
  const [year, month, day] = yearFirst
    ? yearFirst.slice(1)
    : [dayFirst![3], dayFirst![2], dayFirst![1]];

  return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
}

function asMap(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

/** An own property only: a field may be called `constructor`. */
function own(value: unknown, name: string): unknown {
  const map = asMap(value);

  return map && Object.hasOwn(map, name) ? map[name] : undefined;
}
