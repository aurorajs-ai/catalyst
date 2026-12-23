/**
 * The `.agent` file: `blueprint/<bc>/agents/<agent>.agent`. Format reference:
 * `.claude/skills/catalyst-cli/references/agent-file.md`.
 */
import YAML from 'yaml';

import {
  findToolsAgentTemplateProblems,
  TOOLS_AGENT_INPUT_FIELD_TYPES,
  type ToolsAgentInputFields,
} from './tools-check-agent-template.function.ts';

export const AGENT_SCALAR_TYPES = [
  'text',
  'number',
  'integer',
  'boolean',
] as const;
export const AGENT_COMPARATORS = [
  'exact',
  'number',
  'date',
  'text',
  'containsAll',
  'none',
] as const;

export type AgentScalarType = (typeof AGENT_SCALAR_TYPES)[number];
export type AgentComparatorName = (typeof AGENT_COMPARATORS)[number];
export type AgentOutputType = 'list' | 'object' | AgentScalarType;

export interface AgentOutputField {
  /** Absent when the field declares `anyOf`. A list writes a JSON Schema type array. */
  type?: (AgentScalarType | 'null')[] | AgentOutputType;
  anyOf?: AgentOutputBranch[];
  nullable?: boolean;
  enum?: string[];
  description?: string;
  stored?: boolean;
  compare?: AgentComparatorName;
  tolerance?: number;
  fields?: AgentOutputFields;
  items?: AgentOutputField;
  key?: string[];
}

export interface AgentOutputBranch {
  type: 'list' | 'null' | AgentScalarType;
  enum?: string[];
  items?: AgentOutputField;
}

export type AgentOutputFields = Record<string, AgentOutputField>;

export interface AgentContent {
  provider: string;
  model: string;
  effort: string;
  maxTokens: number;
  systemPrompt: string;
  messageTemplate: string;
}

export interface AgentFile {
  code: string;
  major: number;
  input: ToolsAgentInputFields;
  output: AgentOutputFields;
  content: AgentContent;
}

export type AgentFileResult =
  { ok: false; problems: string[] } | { agent: AgentFile; ok: true };

/** One of the kinds a field can take: `nullable`, a type array and `anyOf` all reduce to these. */
export interface AgentAlternative {
  type: 'null' | string;
  enum?: string[];
  fields?: Record<string, unknown>;
  items?: unknown;
}

export function alternativesOf(field: AgentOutputField): AgentAlternative[] {
  if (field.anyOf) return field.anyOf;
  if (Array.isArray(field.type))
    return field.type.map((type) => ({ enum: undefined, type }));

  const own: AgentAlternative = {
    enum: field.enum,
    fields: field.fields,
    items: field.items,
    type: field.type!,
  };
  return field.nullable ? [own, { type: 'null' }] : [own];
}

type Report = (path: string, message: string) => void;
type Node = Record<string, unknown>;

const FIELD_NAME = /^[A-Za-z]\w*$/;
const CODE = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;
const ROOT_KEYS = ['code', 'major', 'input', 'output', 'content'];
const CONTENT_TEXTS = [
  'provider',
  'model',
  'effort',
  'systemPrompt',
  'messageTemplate',
];

const COMPARATORS_BY_TYPE: Record<string, AgentComparatorName[]> = {
  boolean: ['exact', 'none'],
  integer: ['exact', 'number', 'none'],
  list: ['exact', 'containsAll', 'none'],
  number: ['exact', 'number', 'none'],
  text: ['exact', 'text', 'date', 'none'],
};

export function parseAgentFile(source: string, code: string): AgentFileResult {
  let document: unknown;
  try {
    document = YAML.parse(source);
  } catch (error) {
    return {
      ok: false,
      problems: [`not a valid YAML file: ${(error as Error).message}`],
    };
  }

  const problems: string[] = [];
  const report: Report = (path, message) =>
    problems.push(path ? `${path}: ${message}` : message);
  validateDocument(document, code, report);

  return problems.length > 0
    ? { ok: false, problems }
    : { agent: document as AgentFile, ok: true };
}

function validateDocument(
  document: unknown,
  code: string,
  report: Report,
): void {
  if (!isMap(document)) {
    report('', 'the file must be a map');
    return;
  }

  rejectUnknownKeys(document, ROOT_KEYS, '', report);
  if (typeof document.code !== 'string' || !CODE.test(document.code)) {
    report('code', 'must be a kebab-case text');
  } else if (document.code !== code) {
    report('code', `must equal the file name "${code}"`);
  }
  if (!isPositiveInteger(document.major))
    report('major', 'must be an integer of 1 or more');

  let inputIsValid = true;
  validateFields(
    document.input,
    'input',
    (path, message) => {
      inputIsValid = false;
      report(path, message);
    },
    validateInputField,
  );
  validateFields(document.output, 'output', report, validateOutputField);
  validateContent(
    document.content,
    inputIsValid ? (document.input as ToolsAgentInputFields) : undefined,
    report,
  );
}

function validateContent(
  content: unknown,
  input: ToolsAgentInputFields | undefined,
  report: Report,
): void {
  if (!isMap(content)) {
    report('content', 'must be a map');
    return;
  }

  rejectUnknownKeys(
    content,
    [...CONTENT_TEXTS, 'maxTokens'],
    'content',
    report,
  );
  for (const key of CONTENT_TEXTS) {
    if (!isText(content[key]))
      report(`content.${key}`, 'must be a non-empty text');
  }
  if (!isPositiveInteger(content.maxTokens)) {
    report('content.maxTokens', 'must be an integer of 1 or more');
  }

  if (input && isText(content.messageTemplate)) {
    for (const problem of findToolsAgentTemplateProblems(
      content.messageTemplate,
      input,
    )) {
      report('content.messageTemplate', problem);
    }
  }
}

type FieldValidator = (
  field: Node,
  path: string,
  report: Report,
  place: Place,
) => void;

/** Where a node sits: a named field of the root or of an object, or the item of a list. */
type Place = 'field' | 'item' | 'root';

function validateFields(
  fields: unknown,
  path: string,
  report: Report,
  validate: FieldValidator,
  place: Place = 'root',
): void {
  if (!isMap(fields) || Object.keys(fields).length === 0) {
    report(path, 'must be a map with at least one field');
    return;
  }

  for (const [name, field] of Object.entries(fields)) {
    const fieldPath = `${path}.${name}`;
    // Also keeps the declared order: a map moves integer-like names to the front.
    if (!FIELD_NAME.test(name)) {
      report(
        fieldPath,
        'field name must be a letter followed by letters, digits or "_"',
      );
    } else if (isMap(field)) {
      validate(field, fieldPath, report, place);
    } else {
      report(fieldPath, 'must be a map');
    }
  }
}

function validateInputField(
  field: Node,
  path: string,
  report: Report,
  place: Place,
): void {
  const { type } = field;
  if (!(TOOLS_AGENT_INPUT_FIELD_TYPES as readonly unknown[]).includes(type)) {
    report(
      `${path}.type`,
      `unknown type "${String(type)}" (allowed: ${TOOLS_AGENT_INPUT_FIELD_TYPES.join(', ')})`,
    );
    return;
  }
  if ((type === 'document' || type === 'conversation') && place !== 'root') {
    report(`${path}.type`, `"${type}" is only allowed at the top level`);
  }

  const allowed = ['type', 'nullable'];
  if (place !== 'item') allowed.push('required', 'stored');
  if (type === 'text') allowed.push('enum');
  if (type === 'object') allowed.push('fields');
  if (type === 'list') allowed.push('items');
  rejectUnknownKeys(field, allowed, path, report);
  validateFlagsAndEnum(field, path, report);

  if (type === 'object') {
    validateFields(
      field.fields,
      isMap(field.fields) ? path : `${path}.fields`,
      report,
      validateInputField,
      'field',
    );
  }
  if (type === 'list') {
    if (isMap(field.items))
      validateInputField(field.items, `${path}[]`, report, 'item');
    else report(`${path}.items`, 'must be a map');
  }
}

function validateOutputField(
  field: Node,
  path: string,
  report: Report,
  place: Place,
): void {
  if ((field.type === undefined) === (field.anyOf === undefined)) {
    report(path, 'declares exactly one of "type" and "anyOf"');
    return;
  }

  const allowed = ['nullable', 'description'];
  if (place !== 'item') allowed.push('stored', 'compare', 'tolerance');
  let broken = false;
  const track: Report = (where, message) => {
    broken = true;
    report(where, message);
  };

  if (field.anyOf !== undefined) {
    rejectUnknownKeys(field, [...allowed, 'anyOf'], path, track);
    validateAnyOf(field.anyOf, path, track);
  } else if (Array.isArray(field.type)) {
    rejectUnknownKeys(field, [...allowed, 'type'], path, track);
    validateTypeArray(field.type, path, track);
  } else {
    validateSimpleType(field, path, track, place, allowed);
  }

  if (
    (field.anyOf !== undefined || Array.isArray(field.type)) &&
    field.nullable !== undefined
  ) {
    track(
      `${path}.nullable`,
      'say it once: add "null" to "type" or to "anyOf"',
    );
  }
  validateFlagsAndEnum(field, path, track);
  if (field.description !== undefined && !isText(field.description)) {
    track(`${path}.description`, 'must be a non-empty text');
  }

  // A comparator is judged against the type, so a broken type would only add noise.
  if (place !== 'item' && !broken) {
    validateComparator(field as AgentOutputField, path, report);
  }
}

function validateSimpleType(
  field: Node,
  path: string,
  report: Report,
  place: Place,
  common: string[],
): void {
  const { type } = field;
  const scalar = (AGENT_SCALAR_TYPES as readonly unknown[]).includes(type);
  if (!scalar && type !== 'object' && type !== 'list') {
    report(
      `${path}.type`,
      `unknown type "${String(type)}" (allowed: ${[...AGENT_SCALAR_TYPES, 'object', 'list'].join(', ')})`,
    );
    return;
  }

  const allowed = [...common, 'type'];
  if (type === 'text') allowed.push('enum');
  if (type === 'object') allowed.push('fields');
  if (type === 'list')
    allowed.push('items', ...(place === 'item' ? [] : ['key']));
  rejectUnknownKeys(field, allowed, path, report);

  if (type === 'object') {
    validateFields(
      field.fields,
      isMap(field.fields) ? path : `${path}.fields`,
      report,
      validateOutputField,
      'field',
    );
  }
  if (type !== 'list') return;

  const { items } = field;
  if (!isMap(items)) {
    report(`${path}.items`, 'must be a map');
  } else if (
    items.type === 'list' ||
    Array.isArray(items.type) ||
    items.anyOf !== undefined
  ) {
    report(`${path}[]`, 'the items of a list are scalars or objects');
  } else {
    validateOutputField(items, `${path}[]`, report, 'item');
  }
}

function validateTypeArray(
  types: unknown[],
  path: string,
  report: Report,
): void {
  const allowed = new Set<unknown>([...AGENT_SCALAR_TYPES, 'null']);
  if (
    types.length < 2 ||
    new Set(types).size !== types.length ||
    !types.every((type) => allowed.has(type))
  ) {
    report(
      `${path}.type`,
      `a type array lists two or more of ${AGENT_SCALAR_TYPES.join(', ')} and 'null' (quoted)`,
    );
  }
}

function validateAnyOf(branches: unknown, path: string, report: Report): void {
  if (!Array.isArray(branches) || branches.length < 2) {
    report(`${path}.anyOf`, 'must list two or more alternatives');
    return;
  }

  for (const [index, branch] of branches.entries()) {
    const branchPath = `${path}.anyOf[${index}]`;
    const type: unknown = isMap(branch) ? branch.type : undefined;
    const allowed: unknown[] = [...AGENT_SCALAR_TYPES, 'list', 'null'];
    if (!isMap(branch) || !allowed.includes(type)) {
      report(
        branchPath,
        `must declare a "type" among ${AGENT_SCALAR_TYPES.join(', ')}, list and 'null' (quoted)`,
      );
      continue;
    }

    rejectUnknownKeys(
      branch,
      [
        'type',
        ...(type === 'text' ? ['enum'] : []),
        ...(type === 'list' ? ['items'] : []),
      ],
      branchPath,
      report,
    );
    validateFlagsAndEnum(branch, branchPath, report);
    if (type !== 'list') continue;

    const { items } = branch;
    if (
      !isMap(items) ||
      !(AGENT_SCALAR_TYPES as readonly unknown[]).includes(items.type)
    ) {
      report(`${branchPath}.items`, 'the list of an alternative holds scalars');
    } else {
      rejectUnknownKeys(items, ['type', 'enum'], `${branchPath}.items`, report);
      validateFlagsAndEnum(items, `${branchPath}.items`, report);
    }
  }
}

function validateComparator(
  field: AgentOutputField,
  path: string,
  report: Report,
): void {
  const values = alternativesOf(field).filter(
    (alternative) => alternative.type !== 'null',
  );
  const isLeaf = !values.some(
    (value) =>
      value.type === 'object' ||
      (value.type === 'list' &&
        (value.items as Node | undefined)?.type === 'object'),
  );
  const compare = field.compare as unknown;

  if (!isLeaf) {
    if (compare !== undefined || field.tolerance !== undefined) {
      report(
        `${path}.compare`,
        'only a leaf is compared: declare it on the fields inside',
      );
    }
    validateKey(field, values[0], path, report);
    return;
  }
  if (field.key !== undefined)
    report(`${path}.key`, 'only a list of objects has a key');

  if (compare === undefined) {
    report(
      `${path}.compare`,
      `is missing (one of ${AGENT_COMPARATORS.join(', ')})`,
    );
  } else if (!(AGENT_COMPARATORS as readonly unknown[]).includes(compare)) {
    report(
      `${path}.compare`,
      `unknown comparator "${String(compare)}" (allowed: ${AGENT_COMPARATORS.join(', ')})`,
    );
  } else if (
    !values.some((value) =>
      COMPARATORS_BY_TYPE[value.type]?.includes(field.compare!),
    )
  ) {
    report(
      `${path}.compare`,
      `"${field.compare}" does not apply to the type of the field`,
    );
  }

  const { tolerance } = field;
  if (
    compare === 'number' &&
    !(
      typeof tolerance === 'number' &&
      tolerance >= 0 &&
      Number.isFinite(tolerance)
    )
  ) {
    report(
      `${path}.tolerance`,
      'the "number" comparator needs a tolerance of 0 or more',
    );
  } else if (compare !== 'number' && tolerance !== undefined) {
    report(`${path}.tolerance`, 'only the "number" comparator has a tolerance');
  }
}

function validateKey(
  field: AgentOutputField,
  value: AgentAlternative,
  path: string,
  report: Report,
): void {
  const { key } = field as { key?: unknown };
  if (key === undefined) return;
  if (value.type !== 'list') {
    report(`${path}.key`, 'only a list of objects has a key');
    return;
  }
  if (!Array.isArray(key) || key.length === 0) {
    report(`${path}.key`, 'must list one or more fields of the items');
    return;
  }

  const fields = (value.items as { fields?: AgentOutputFields }).fields ?? {};
  for (const name of key as unknown[]) {
    const target =
      typeof name === 'string' && Object.hasOwn(fields, name)
        ? fields[name]
        : undefined;
    if (!(AGENT_SCALAR_TYPES as readonly unknown[]).includes(target?.type)) {
      report(
        `${path}.key`,
        `"${String(name)}" is not a scalar field of the items`,
      );
    }
  }
}

function validateFlagsAndEnum(field: Node, path: string, report: Report): void {
  for (const flag of ['nullable', 'required', 'stored']) {
    if (field[flag] !== undefined && typeof field[flag] !== 'boolean') {
      report(`${path}.${flag}`, 'must be true or false');
    }
  }

  const values = field.enum;
  if (values === undefined) return;
  if (
    !Array.isArray(values) ||
    values.length === 0 ||
    !values.every((value) => isText(value)) ||
    new Set(values).size !== values.length
  ) {
    report(`${path}.enum`, 'must list distinct non-empty texts');
  }
}

function rejectUnknownKeys(
  node: Node,
  allowed: string[],
  path: string,
  report: Report,
): void {
  for (const key of Object.keys(node)) {
    if (!allowed.includes(key)) report(path, `unknown key "${key}"`);
  }
}

function isMap(value: unknown): value is Node {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '';
}

function isPositiveInteger(value: unknown): boolean {
  return Number.isInteger(value) && (value as number) >= 1;
}
