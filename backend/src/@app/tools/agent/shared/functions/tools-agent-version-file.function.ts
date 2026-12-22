import { LineCounter, parseDocument, stringify, visit } from 'yaml';

/** Far above a real version and below the request limit of the server. */
export const TOOLS_AGENT_VERSION_FILE_MAX_BYTES = 64 * 1024;

export interface ToolsAgentVersionFileContent {
  provider: string;
  model: string;
  effort: string;
  maxTokens: number;
  systemPrompt: string;
  messageTemplate: string;
  descriptions: Record<string, string>;
}

/** A version as it travels between environments: its content, never the shape. */
export interface ToolsAgentVersionFile {
  code: string;
  boundedContext: string;
  major: number;
  minor: number;
  shapeHash: string;
  content: ToolsAgentVersionFileContent;
}

const ROOT_KEYS = ['code', 'boundedContext', 'version', 'shapeHash', 'content'];
const CONTENT_KEYS = [
  'provider',
  'model',
  'effort',
  'maxTokens',
  'systemPrompt',
  'messageTemplate',
  'descriptions',
];

export function toolsSerializeAgentVersionFile(file: ToolsAgentVersionFile): string {
  const { code, boundedContext, major, minor, shapeHash, content } = file;

  return stringify(
    { code, boundedContext, version: `${major}.${minor}`, shapeHash, content },
    // No folding, so that a long line of a prompt stays one line.
    { lineWidth: 0, aliasDuplicateObjects: false },
  );
}

/**
 * Parses an imported file. An error says where and what, and never repeats the content of the
 * file, which can end up in a log.
 */
export function toolsParseAgentVersionFile(source: string): ToolsAgentVersionFile {
  if (Buffer.byteLength(source, 'utf8') > TOOLS_AGENT_VERSION_FILE_MAX_BYTES) {
    throw new Error(`the file is larger than ${TOOLS_AGENT_VERSION_FILE_MAX_BYTES} bytes`);
  }

  const root = asMap(readYaml(source), 'the file');
  assertKeys(root, ROOT_KEYS, '');
  const content = asMap(root.content, '"content"');
  assertKeys(content, CONTENT_KEYS, 'content.');

  const version = /^(\d{1,9})\.(\d{1,9})$/.exec(asText(root.version, 'version'));
  if (!version) throw new Error('"version" must be a quoted text such as "1.4"');

  const descriptions = asMap(content.descriptions, '"content.descriptions"');
  if (Object.values(descriptions).some((value) => typeof value !== 'string')) {
    throw new Error('every value of "content.descriptions" must be a text');
  }
  if (typeof content.maxTokens !== 'number') {
    throw new Error('"content.maxTokens" must be a number');
  }

  return {
    code: asText(root.code, 'code'),
    boundedContext: asText(root.boundedContext, 'boundedContext'),
    major: Number(version[1]),
    minor: Number(version[2]),
    shapeHash: asText(root.shapeHash, 'shapeHash'),
    content: {
      provider: asText(content.provider, 'content.provider'),
      model: asText(content.model, 'content.model'),
      effort: asText(content.effort, 'content.effort'),
      maxTokens: content.maxTokens,
      systemPrompt: asText(content.systemPrompt, 'content.systemPrompt'),
      messageTemplate: asText(content.messageTemplate, 'content.messageTemplate'),
      descriptions: descriptions as Record<string, string>,
    },
  };
}

function readYaml(source: string): unknown {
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

function asMap(value: unknown, name: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(`${name} must be a map`);
  }

  return value as Record<string, unknown>;
}

function asText(value: unknown, name: string): string {
  if (typeof value !== 'string') throw new Error(`"${name}" must be a text`);

  return value;
}

function assertKeys(map: Record<string, unknown>, keys: string[], prefix: string): void {
  const unknown = Object.keys(map).find((key) => !keys.includes(key));
  if (unknown !== undefined) throw new Error(`unknown key "${prefix}${unknown}"`);

  const missing = keys.find((key) => !Object.hasOwn(map, key));
  if (missing !== undefined) throw new Error(`the key "${prefix}${missing}" is missing`);
}
