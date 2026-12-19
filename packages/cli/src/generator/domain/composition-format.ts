/**
 * Formatting shared by the composition generators of both stacks. It reproduces what the scaffold's
 * Prettier (`printWidth` 100, organize-imports) prints, so a render is already a formatted tree.
 */

import { BLUEPRINT_FOLDER } from './config.ts';

export const PRINT_WIDTH = 100;
export const INDENT = '  ';

export const HEADER_WITH_DEVELOPER_COUNTERPART = `/**
 * @aurora-catalyst-generated
 * @source ${BLUEPRINT_FOLDER}/packages
 *
 * Composed from the installed package manifests on every render. Register project entries in
 * project.composition.ts instead of editing this file.
 */
`;

export function compareIgnoringCase(a: string, b: string): number {
  const left = a.toUpperCase();
  const right = b.toUpperCase();

  if (left < right) return -1;

  return left > right ? 1 : 0;
}

function isRelative(specifier: string): boolean {
  return specifier.startsWith('.');
}

interface ImportEntry {
  names: Set<string>;
  specifier: string;
  typeOnly: boolean;
}

/** Import declarations ordered and wrapped as the organize-imports Prettier plugin leaves them. */
export class ImportBlock {
  private readonly entries = new Map<string, ImportEntry>();

  /** `typeOnly` renders `import type { ... }`; a specifier may carry both a value and a type import. */
  add(specifier: string, name: string, typeOnly = false): void {
    const key = `${typeOnly ? 'type ' : ''}${specifier}`;
    const entry = this.entries.get(key) ?? {
      names: new Set<string>(),
      specifier,
      typeOnly,
    };

    entry.names.add(name);
    this.entries.set(key, entry);
  }

  render(): string {
    const sorted = [...this.entries.values()].sort((a, b) => {
      if (isRelative(a.specifier) !== isRelative(b.specifier))
        return isRelative(a.specifier) ? 1 : -1;

      const bySpecifier = compareIgnoringCase(a.specifier, b.specifier);

      if (bySpecifier !== 0) return bySpecifier;

      return Number(a.typeOnly) - Number(b.typeOnly);
    });

    return sorted
      .map(({ names: nameSet, specifier, typeOnly }) => {
        const keyword = typeOnly ? 'import type' : 'import';
        const names = [...nameSet].sort(compareIgnoringCase);
        const single = `${keyword} { ${names.join(', ')} } from '${specifier}';`;

        if (names.length === 1 || single.length <= PRINT_WIDTH)
          return `${single}\n`;

        const lines = names.map((name) => `${INDENT}${name},\n`).join('');

        return `${keyword} {\n${lines}} from '${specifier}';\n`;
      })
      .join('');
  }
}

/** `key: value,` that moves the value to its own line when the property does not fit. */
export function property(indent: string, key: string, value: string): string {
  const line = `${indent}${key}: ${value},`;

  if (line.length <= PRINT_WIDTH) return `${line}\n`;

  return `${indent}${key}:\n${indent}${INDENT}${value},\n`;
}

/** `key: [a, b] suffix,` that expands one element per line when the array does not fit. */
export function arrayProperty(
  indent: string,
  key: string,
  items: string[],
  suffix = '',
): string {
  const line = `${indent}${key}: [${items.join(', ')}]${suffix},`;

  if (line.length <= PRINT_WIDTH) return `${line}\n`;

  const elements = items.map((item) => `${indent}${INDENT}${item},\n`).join('');

  return `${indent}${key}: [\n${elements}${indent}]${suffix},\n`;
}

/** `key: head(argument),` that breaks the call arguments when the property does not fit. */
export function callProperty(
  indent: string,
  key: string,
  head: string,
  argument: string,
): string {
  const line = `${indent}${key}: ${head}(${argument}),`;

  if (line.length <= PRINT_WIDTH) return `${line}\n`;

  return `${indent}${key}: ${head}(\n${indent}${INDENT}${argument},\n${indent}),\n`;
}

export function unique<T>(items: T[]): T[] {
  return [...new Set(items)];
}

/** `<prefix>[a, b];` that expands one element per line when the statement does not fit. */
export function arrayStatement(prefix: string, items: string[]): string {
  const line = `${prefix}[${items.join(', ')}];`;

  if (line.length <= PRINT_WIDTH) return `${line}\n`;

  const elements = items.map((item) => `${INDENT}${item},\n`).join('');

  return `${prefix}[\n${elements}];\n`;
}

/** `<indent>{ a: b, c: d },` that expands to one property per line when it does not fit. */
export function inlineObjectElement(
  indent: string,
  entries: [string, string][],
): string {
  const line = `${indent}{ ${entries.map(([key, value]) => `${key}: ${value}`).join(', ')} },`;

  if (line.length <= PRINT_WIDTH) return `${line}\n`;

  const lines = entries
    .map(([key, value]) => `${indent}${INDENT}${key}: ${value},\n`)
    .join('');

  return `${indent}{\n${lines}${indent}},\n`;
}
