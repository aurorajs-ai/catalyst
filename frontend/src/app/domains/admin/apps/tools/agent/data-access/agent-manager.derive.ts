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
    fields: original?.fields ?? [],
  };
};
