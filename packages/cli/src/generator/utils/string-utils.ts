/** Pure string case-conversion utilities. No prototype pollution — call as functions. */
import { camelCase, flow, kebabCase, snakeCase, upperFirst } from 'lodash-es';

const WORD_SEPARATORS = /[\s\-_./]+/;
const CAMEL_BOUNDARY = /([a-z\d])([A-Z])/g;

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

/**
 * Title Case default label for an enum option literal (`MOBILE` -> `Mobile`,
 * `EVENT_MESH` -> `Event Mesh`). Splits on `_` only — enum options are always
 * UPPER_SNAKE_CASE by convention (see `getPropertyEnumOptions`), so this does
 * NOT need the camelCase-boundary splitting `words()` applies for identifiers.
 */
export function humanizeEnumOption(input: string): string {
  return input
    .split('_')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

export function first<T>(arr: T[]): T | undefined {
  return arr[0];
}

export function last<T>(arr: T[]): T | undefined {
  return arr.at(-1);
}

/** Strip 'I18n' from `text` when `i18n` is true. */
export function replaceI18n(text: string, i18n: boolean): string {
  return i18n ? text.replaceAll('I18n', '') : text;
}

/** Ternary expressed as a function: `ternary(condition, trueVal, falseVal)`. */
export function ternary<T>(condition: unknown, trueVal: T, falseVal: T): T {
  return condition ? trueVal : falseVal;
}

/**
 * Prepend `spaces` columns of indentation to every non-empty line of `text`.
 *
 * Used by partials that include other partials whose output is emitted from
 * column 0 (the partial does not know its caller's nesting level). The caller
 * passes the rendered include through `indent()` to align it with the
 * surrounding HTML in the wrapper template.
 *
 * Empty lines are left untouched to avoid introducing trailing whitespace.
 */
export function indent(text: string, spaces: number): string {
  if (spaces <= 0) return text;
  const prefix = ' '.repeat(spaces);
  return text
    .split('\n')
    .map((line) => (line.length === 0 ? line : prefix + line))
    .join('\n');
}

/**
 * Renders `text` as a single-quoted TypeScript string literal whose runtime value equals `text`:
 * backslash, quote, line breaks and the two Unicode line separators are escaped.
 */
export function toSingleQuotedLiteral(text: string): string {
  // The two separators are built from code points: written literally they are line terminators
  // inside this very source file.
  const lineSeparator = String.fromCodePoint(0x20_28);
  const paragraphSeparator = String.fromCodePoint(0x20_29);
  const escaped = text
    .replaceAll('\\', String.raw`\\`)
    .replaceAll("'", String.raw`\'`)
    .replaceAll('\n', String.raw`\n`)
    .replaceAll('\r', String.raw`\r`)
    .replaceAll(lineSeparator, String.raw`\u2028`)
    .replaceAll(paragraphSeparator, String.raw`\u2029`);

  return `'${escaped}'`;
}
