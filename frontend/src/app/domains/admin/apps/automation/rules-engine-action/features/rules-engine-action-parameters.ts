/**
 * Hand-written: the generator excludes jsonb by design, so the action forms edit `parameters` as
 * JSON text. Empty text is NULL; the text is validated on every keystroke, never silently coerced.
 */
export const parametersToText = (value: unknown): string =>
  value === null || value === undefined ? '' : JSON.stringify(value, null, 2);

export const isParametersTextValid = (text: string | null | undefined): boolean => {
  if (!text?.trim()) return true;
  try {
    JSON.parse(text);
    return true;
  } catch {
    return false;
  }
};

export const textToParameters = (text: string | null | undefined): unknown =>
  text?.trim() ? JSON.parse(text) : null;
