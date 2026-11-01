/**
 * Comparison and reporting of the parity harness. Pure: it takes the entries each side registers
 * and says what differs, which differences a call declared as expected (with the reason), and which
 * declared exceptions matched nothing, so a stale exception fails instead of lingering.
 */

export type ParitySide = 'generated' | 'imperative';

/** One thing a composition file registers, as the extractors read it. */
export interface ParityEntry {
  category: string;
  entry: string;
  /** Path relative to the monorepo root, e.g. `backend/src/app.module.ts`. */
  file: string;
}

export interface ParityDifference extends ParityEntry {
  /** The side that registers the entry; the other side does not. */
  presentIn: ParitySide;
}

/**
 * A difference a call expects, named and justified. Every field but `file` and `reason` narrows the
 * match; leaving `category` or `entry` out covers the whole file or category, which is how a
 * package set declares a file handled by a later task.
 */
export interface ParityException {
  category?: string;
  entry?: RegExp | string;
  file: string;
  presentIn?: ParitySide;
  reason: string;
}

export interface ExceptedDifference extends ParityDifference {
  reason: string;
}

export interface ParityReport {
  excepted: ExceptedDifference[];
  isParity: boolean;
  /** Declared exceptions that matched no difference. */
  stale: ParityException[];
  unexpected: ParityDifference[];
}

const key = ({ category, entry, file }: ParityEntry): string =>
  JSON.stringify([file, category, entry]);

/** Set difference both ways: entries present on one side only. Order and duplicates are ignored. */
export function compareEntries(
  imperative: ParityEntry[],
  generated: ParityEntry[],
): ParityDifference[] {
  const imperativeKeys = new Set(imperative.map((item) => key(item)));
  const generatedKeys = new Set(generated.map((item) => key(item)));
  const seen = new Set<string>();
  const differences: ParityDifference[] = [];

  const collect = (items: ParityEntry[], other: Set<string>, presentIn: ParitySide): void => {
    for (const item of items) {
      const itemKey = `${presentIn}:${key(item)}`;

      if (other.has(key(item)) || seen.has(itemKey)) continue;

      seen.add(itemKey);
      differences.push({ ...item, presentIn });
    }
  };

  collect(imperative, generatedKeys, 'imperative');
  collect(generated, imperativeKeys, 'generated');

  return differences.sort(
    (a, b) =>
      a.file.localeCompare(b.file) ||
      a.category.localeCompare(b.category) ||
      a.entry.localeCompare(b.entry) ||
      a.presentIn.localeCompare(b.presentIn),
  );
}

function matches(exception: ParityException, difference: ParityDifference): boolean {
  if (exception.file !== difference.file) return false;
  if (exception.category !== undefined && exception.category !== difference.category) return false;
  if (exception.presentIn !== undefined && exception.presentIn !== difference.presentIn) return false;
  if (exception.entry === undefined) return true;

  return typeof exception.entry === 'string'
    ? exception.entry === difference.entry
    : exception.entry.test(difference.entry);
}

export function classifyDifferences(
  differences: ParityDifference[],
  exceptions: ParityException[],
): ParityReport {
  const used = new Set<ParityException>();
  const excepted: ExceptedDifference[] = [];
  const unexpected: ParityDifference[] = [];

  for (const difference of differences) {
    const exception = exceptions.find((candidate) => matches(candidate, difference));

    if (exception) {
      used.add(exception);
      excepted.push({ ...difference, reason: exception.reason });
    } else {
      unexpected.push(difference);
    }
  }

  const stale = exceptions.filter((exception) => !used.has(exception));

  return { excepted, isParity: unexpected.length === 0 && stale.length === 0, stale, unexpected };
}

function group(differences: Array<ParityDifference & { reason?: string }>): string[] {
  const lines: string[] = [];
  let file = '';
  let category = '';

  for (const difference of differences) {
    if (difference.file !== file) {
      file = difference.file;
      category = '';
      lines.push(`  ${file}`);
    }

    if (difference.category !== category) {
      category = difference.category;
      lines.push(`    [${category}]`);
    }

    const reason = difference.reason ? `  (${difference.reason})` : '';

    lines.push(`      only ${difference.presentIn}: ${difference.entry}${reason}`);
  }

  return lines;
}

/** A readable list: unexpected differences per file and category, expected ones, stale exceptions. */
export function formatReport(report: ParityReport): string {
  const lines: string[] = [];

  if (report.unexpected.length > 0) {
    lines.push(`Unexpected differences (${report.unexpected.length}):`, ...group(report.unexpected));
  }

  if (report.excepted.length > 0) {
    lines.push(`Expected differences (${report.excepted.length}):`, ...group(report.excepted));
  }

  if (report.stale.length > 0) {
    lines.push(
      `Stale exceptions (${report.stale.length}), they matched no difference:`,
      ...report.stale.map(
        (exception) =>
          `  stale exception ${exception.file}${exception.category ? ` [${exception.category}]` : ''}${exception.entry ? ` ${String(exception.entry)}` : ''}: ${exception.reason}`,
      ),
    );
  }

  return lines.length > 0 ? lines.join('\n') : 'Parity: no differences.';
}
