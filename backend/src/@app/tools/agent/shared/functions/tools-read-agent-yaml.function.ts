import { LineCounter, parseDocument, visit } from 'yaml';

/**
 * Reads a YAML file a person uploads. An error says where and what, and never repeats the content
 * of the file, which can end up in a log.
 */
export function toolsReadAgentYaml(source: string, maxBytes: number): unknown {
  if (Buffer.byteLength(source, 'utf8') > maxBytes) {
    throw new Error(`the file is larger than ${maxBytes} bytes`);
  }

  const lineCounter = new LineCounter();
  const document = parseDocument(source, { lineCounter, customTags: [], merge: false });
  // A tag the parser does not know is only a warning for it; here it is refused.
  const [problem] = [...document.errors, ...document.warnings];
  if (problem) {
    const { line, col } = lineCounter.linePos(problem.pos[0]);
    throw new Error(`the file is not valid YAML (${problem.code}, line ${line}, column ${col})`);
  }

  // Aliases are how a small file expands into a huge value.
  let hasAlias = false;
  visit(document, {
    Alias: () => {
      hasAlias = true;
      return visit.BREAK;
    },
  });
  if (hasAlias) throw new Error('the file must not use an alias');

  return document.toJS({ maxAliasCount: 0 });
}

export function toolsAsYamlMap(value: unknown, name: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(`${name} must be a map`);
  }

  return value as Record<string, unknown>;
}

export function toolsAsYamlText(value: unknown, name: string): string {
  if (typeof value !== 'string') throw new Error(`"${name}" must be a text`);

  return value;
}

export function toolsAssertYamlKeys(
  map: Record<string, unknown>,
  keys: string[],
  prefix: string,
): void {
  const unknown = Object.keys(map).find((key) => !keys.includes(key));
  if (unknown !== undefined) throw new Error(`unknown key "${prefix}${unknown}"`);

  const missing = keys.find((key) => !Object.hasOwn(map, key));
  if (missing !== undefined) throw new Error(`the key "${prefix}${missing}" is missing`);
}
