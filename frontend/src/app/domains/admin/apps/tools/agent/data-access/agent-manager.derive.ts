import { CombinedGraphQLErrors } from '@apollo/client/errors';

export interface AgentInputFieldRow {
  path: string;
  type: string;
  required: boolean;
}

export interface AgentDescriptionEntry {
  path: string;
  text: string;
}

export interface AgentUsagePeriod {
  from: string;
  to: string;
}

export interface AgentApiError {
  /** Transloco key the API sends, the only stable identifier of a refusal. */
  translation: string | null;
  message: string;
  /** Values the Transloco text of the key interpolates. */
  params: Record<string, string>;
  fields: string[];
}

interface InputField {
  type: string;
  required?: boolean;
  fields?: Record<string, InputField>;
  items?: InputField;
}

export const newestMajor = <T extends { number: number }>(majors: readonly T[]): T | null =>
  majors.reduce<T | null>(
    (newest, major) => (!newest || major.number > newest.number ? major : newest),
    null,
  );

export const inputFieldRows = (definition: unknown, prefix = ''): AgentInputFieldRow[] =>
  Object.entries((definition ?? {}) as Record<string, InputField>).flatMap(([name, field]) => {
    const path = `${prefix}${name}`;
    const row = { path, type: field.type, required: field.required !== false };

    if (field.fields) return [row, ...inputFieldRows(field.fields, `${path}.`)];
    if (field.items?.fields) return [row, ...inputFieldRows(field.items.fields, `${path}[].`)];

    return [row];
  });

export const descriptionEntries = (descriptions: unknown): AgentDescriptionEntry[] =>
  Object.entries((descriptions ?? {}) as Record<string, string>).map(([path, text]) => ({
    path,
    text,
  }));

export const descriptionRecord = (
  entries: readonly AgentDescriptionEntry[],
): Record<string, string> => Object.fromEntries(entries.map(({ path, text }) => [path, text]));

/** The current month in UTC, the calendar the monthly limit counts in. */
export const defaultUsagePeriod = (now: Date): AgentUsagePeriod => {
  const today = now.toISOString().slice(0, 10);

  return { from: `${today.slice(0, 7)}-01`, to: today };
};

/** The API takes a period that ends before `to`, so the last chosen day needs the next midnight. */
export const usagePeriodBounds = (
  from: string | null,
  to: string | null,
): AgentUsagePeriod | null => {
  if (!from || !to || from > to) return null;

  const end = new Date(`${to}T00:00:00.000Z`);
  end.setUTCDate(end.getUTCDate() + 1);

  return { from: `${from}T00:00:00.000Z`, to: end.toISOString() };
};

export const readAgentApiError = (error: unknown): AgentApiError => {
  const original = CombinedGraphQLErrors.is(error)
    ? (error.errors[0]?.extensions?.['originalError'] as Partial<AgentApiError> | undefined)
    : undefined;

  return {
    translation: original?.translation ?? null,
    message: original?.message ?? (error as Error).message,
    params: original?.params ?? {},
    fields: original?.fields ?? [],
  };
};

/**
 * The part of an answer a row of a battery figure names: a top-level field, `list[key]` or
 * `list[].inner[key]`, where the key joins the values of the list keys of the major version.
 */
export const rowValue = (
  answer: unknown,
  row: string,
  listKeys: Record<string, string[]>,
): unknown => {
  const match = /^(.*)\[([^\]]+)\]$/.exec(row);
  if (!match) return valueAt(answer, row);

  const [, path, key] = match;
  const list = path
    .split('[].')
    .reduce<unknown[]>(
      (items, name) => items.flatMap((item) => (valueAt(item, name) as unknown[]) ?? []),
      [answer],
    );
  const found = list.filter(
    (item) => listKeys[path]?.map((name) => String(valueAt(item, name) ?? null)).join(', ') === key,
  );

  return found.length > 1 ? found : found[0];
};

const valueAt = (value: unknown, name: string): unknown =>
  (value as Record<string, unknown> | null | undefined)?.[name];

export const formatJson = (value: unknown): string => {
  if (value === null || value === undefined) return '—';

  return typeof value === 'string' ? value : JSON.stringify(value, null, 2);
};

export const median = (values: readonly (number | null | undefined)[]): number | null => {
  const sorted = values.filter((value): value is number => value != null).sort((a, b) => a - b);
  if (sorted.length === 0) return null;
  const middle = Math.floor(sorted.length / 2);

  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};

export interface AgentCorrectionGroup<T> {
  runId: string;
  createdAt: string;
  isPending: boolean;
  corrections: T[];
}

export const groupCorrections = <
  T extends { runId: string; status: string; createdAt?: string | null },
>(
  corrections: readonly T[],
): AgentCorrectionGroup<T>[] => {
  const groups = new Map<string, AgentCorrectionGroup<T>>();
  for (const correction of corrections) {
    const group = groups.get(correction.runId) ?? {
      runId: correction.runId,
      createdAt: correction.createdAt ?? '',
      isPending: false,
      corrections: [],
    };
    group.corrections.push(correction);
    group.isPending ||= correction.status === 'PENDING';
    groups.set(correction.runId, group);
  }

  return [...groups.values()].sort((left, right) => right.createdAt.localeCompare(left.createdAt));
};
