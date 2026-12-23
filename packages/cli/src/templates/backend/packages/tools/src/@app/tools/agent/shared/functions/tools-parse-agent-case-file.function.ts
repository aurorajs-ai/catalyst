import {
  toolsAssertYamlKeys,
  toolsAsYamlMap,
  toolsAsYamlText,
  toolsReadAgentYaml,
} from './tools-read-agent-yaml.function.js';

/** Below the request limit of the server, which a JSON string of the file must fit in. */
export const TOOLS_AGENT_CASE_FILE_MAX_BYTES = 64 * 1024;

export interface ToolsAgentCaseFileCase {
  name: string;
  input?: unknown;
  startingData?: unknown;
  expectedValues: unknown;
}

/** Hand-written test cases of one major version. */
export interface ToolsAgentCaseFile {
  code: string;
  boundedContext: string;
  major: number;
  cases: ToolsAgentCaseFileCase[];
}

const ROOT_KEYS = ['code', 'boundedContext', 'major', 'cases'];
const CASE_KEYS = ['name', 'input', 'startingData', 'expectedValues'];

/** Parses the file and checks its own shape; each case is checked against the agent later. */
export function toolsParseAgentCaseFile(source: string): ToolsAgentCaseFile {
  const root = toolsAsYamlMap(
    toolsReadAgentYaml(source, TOOLS_AGENT_CASE_FILE_MAX_BYTES),
    'the file',
  );
  toolsAssertYamlKeys(root, ROOT_KEYS, '');
  const { major, cases } = root;
  if (!Number.isInteger(major)) throw new Error('"major" must be a whole number');
  if (!Array.isArray(cases) || cases.length === 0) {
    throw new Error('"cases" must be a list with at least one case');
  }

  return {
    code: toolsAsYamlText(root.code, 'code'),
    boundedContext: toolsAsYamlText(root.boundedContext, 'boundedContext'),
    major: major as number,
    cases: cases.map(parseCase),
  };
}

// The position counts from 1, as a person counts the cases of the file.
function parseCase(value: unknown, index: number): ToolsAgentCaseFileCase {
  const prefix = `cases[${index + 1}]`;
  const map = toolsAsYamlMap(value, `"${prefix}"`);
  // `input` and `startingData` are optional here: the case needs one of the two.
  const optional = ['input', 'startingData'].filter((key) => !Object.hasOwn(map, key));
  toolsAssertYamlKeys(
    map,
    CASE_KEYS.filter((key) => !optional.includes(key)),
    `${prefix}.`,
  );

  return { ...map, name: toolsAsYamlText(map.name, `${prefix}.name`) } as ToolsAgentCaseFileCase;
}
