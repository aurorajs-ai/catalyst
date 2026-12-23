import { ToolsAgentRunError } from '@bridges/tools/agent/index.js';
import type {
  ToolsAgentInputField,
  ToolsAgentInputFields,
} from './tools-check-agent-template.function.js';

/**
 * Checks the input of a run against the input definition of its agent. The error names the path of
 * the first problem and never a value.
 */
export function toolsCheckAgentInput(input: unknown, fields: ToolsAgentInputFields): void {
  checkFields(input, fields, '');
}

function fail(path: string, problem: string): never {
  throw new ToolsAgentRunError('INVALID_INPUT', `The input "${path}" ${problem}`);
}

function checkFields(value: unknown, fields: ToolsAgentInputFields, path: string): void {
  if (!isMap(value)) fail(path || 'input', 'must be an object');

  const prefix = path ? `${path}.` : '';
  // An unknown key would be recorded without anyone having said whether it can be stored.
  const unknown = Object.keys(value).find((key) => !Object.hasOwn(fields, key));
  if (unknown !== undefined) fail(`${prefix}${unknown}`, 'is not declared');

  for (const [name, field] of Object.entries(fields)) {
    const own = value[name];
    if (own === undefined) {
      if (field.required !== false) fail(`${prefix}${name}`, 'is required');
      continue;
    }
    checkValue(own, field, `${prefix}${name}`);
  }
}

function checkValue(value: unknown, field: ToolsAgentInputField, path: string): void {
  if (value === null) {
    if (!field.nullable) fail(path, 'cannot be null');
    return;
  }

  switch (field.type) {
    case 'object': {
      checkFields(value, field.fields!, path);
      break;
    }
    case 'list': {
      if (!Array.isArray(value)) fail(path, 'must be a list');
      value.forEach((item, index) => checkValue(item, field.items!, `${path}[${index}]`));
      break;
    }
    default: {
      if (!SCALAR_CHECKS[field.type](value)) fail(path, `is not a valid ${field.type}`);
      if (field.enum && !field.enum.includes(value as string)) {
        fail(path, 'is not one of the values of the enum');
      }
    }
  }
}

const SCALAR_CHECKS: Record<
  Exclude<ToolsAgentInputField['type'], 'object' | 'list'>,
  (value: unknown) => boolean
> = {
  text: (value) => typeof value === 'string',
  number: (value) => Number.isFinite(value),
  boolean: (value) => typeof value === 'boolean',
  date: isDate,
  document: (value) =>
    isMap(value) && typeof value.mediaType === 'string' && Buffer.isBuffer(value.content),
  conversation: (value) =>
    Array.isArray(value) &&
    value.every(
      (message) =>
        isMap(message) &&
        (message.role === 'user' || message.role === 'assistant') &&
        typeof message.content === 'string',
    ),
};

function isDate(value: unknown): boolean {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(value);

  // A day that does not exist, such as 30 February, rolls over to another one.
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(value);
}

function isMap(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
