/**
 * Pure string case-conversion utilities.
 * No prototype pollution — import and call as functions.
 */
import { camelCase, flow, kebabCase, snakeCase, upperFirst } from 'lodash-es';

const WORD_SEPARATORS = /[\s\-_./]+/;
const CAMEL_BOUNDARY = /([a-z\d])([A-Z])/g;

/** Split a string into normalized lowercase words. */
function words(input: string): string[] {
  return String(input ?? '')
    .replaceAll(CAMEL_BOUNDARY, '$1 $2')
    .split(WORD_SEPARATORS)
    .filter(Boolean)
    .map((w) => w.toLowerCase());
}

/** my-app-name */
export function toKebabCase(input: string): string {
  return kebabCase(input);
}

/** myAppName */
export function toCamelCase(input: string): string {
  return camelCase(input);
}

/** MyAppName */
export function toPascalCase(input: string): string {
  return flow(camelCase, upperFirst)(input);
}

/** my_app_name */
export function toSnakeCase(input: string): string {
  return snakeCase(input);
}

/** MY_APP_NAME */
export function toUpperSnakeCase(input: string): string {
  return words(input)
    .map((w) => w.toUpperCase())
    .join('_');
}

// ─── Template Helpers ────────────────────────────────────────────────

/** Get the first element of an array. */
export function first<T>(arr: T[]): T | undefined {
  return arr[0];
}

/** Get the last element of an array. */
export function last<T>(arr: T[]): T | undefined {
  return arr.at(-1);
}

/** Replace 'I18n' with empty string or vice versa. */
export function replaceI18n(text: string, i18n: boolean): string {
  return i18n ? text.replaceAll('I18n', '') : text;
}

/** JS ternary as a function: ternary(condition, trueVal, falseVal). */
export function ternary<T>(condition: unknown, trueVal: T, falseVal: T): T {
  return condition ? trueVal : falseVal;
}
