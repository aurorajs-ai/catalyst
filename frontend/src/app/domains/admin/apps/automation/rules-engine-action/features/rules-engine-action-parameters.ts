/**
 * Hand-written: the generator excludes jsonb by design, so the action forms edit `parameters` as
 * JSON text. Empty text is NULL, any other text must be a JSON object; the text is validated on every keystroke, never silently coerced.
 */
export const parametersToText = (value: unknown): string =>
  value === null || value === undefined ? '' : JSON.stringify(value, null, 2);

export const isParametersTextValid = (text: string | null | undefined): boolean => {
  if (!text?.trim()) return true;
  try {
    const parsed: unknown = JSON.parse(text);
    return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed);
  } catch {
    return false;
  }
};

export const textToParameters = (text: string | null | undefined): unknown =>
  text?.trim() ? JSON.parse(text) : null;
