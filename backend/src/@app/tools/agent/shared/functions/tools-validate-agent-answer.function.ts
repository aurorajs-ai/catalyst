import { ToolsAgentRunError } from '@bridges/tools/agent/index.js';
import { Ajv, type ErrorObject, type ValidateFunction } from 'ajv';

const ajv = new Ajv({ allowUnionTypes: true });
// By the text of the schema, which is one per major version.
const validators = new Map<string, ValidateFunction>();

/**
 * Parses the answer of a provider and validates it against the schema of the major version. The
 * error names a path of the schema, never a value of the answer.
 */
export function toolsValidateAgentAnswer(text: string, outputSchema: string): unknown {
  let validate = validators.get(outputSchema);
  if (!validate) {
    validate = ajv.compile(JSON.parse(outputSchema));
    validators.set(outputSchema, validate);
  }

  let answer: unknown;
  try {
    answer = JSON.parse(text);
  } catch {
    // The parser message quotes the text.
    throw new ToolsAgentRunError('INVALID_ANSWER', 'The answer is not valid JSON');
  }

  if (!validate(answer)) {
    throw new ToolsAgentRunError('INVALID_ANSWER', describe(validate.errors![0]));
  }

  return answer;
}

// An error of ajv names keys of the answer only for extra properties, whose name is not reported.
function describe({ instancePath, keyword, params }: ErrorObject): string {
  const segments = instancePath.split('/').slice(1);
  if (keyword === 'required') segments.push(params.missingProperty as string);
  const path = segments.reduce(
    (all, segment) =>
      /^\d+$/.test(segment) ? `${all}[${segment}]` : all ? `${all}.${segment}` : segment,
    '',
  );

  return `The answer at "${path || '(root)'}" does not match the schema (${keyword})`;
}
