import { ToolsAgentRunError } from '@bridges/tools/agent/index.js';
import { Ajv, type ErrorObject, type ValidateFunction } from 'ajv';

const ajv = new Ajv({ allowUnionTypes: true });
const validators = new Map<string, ValidateFunction>();

interface JsonSchemaNode {
  properties?: Record<string, JsonSchemaNode>;
  required?: string[];
  items?: JsonSchemaNode;
  anyOf?: JsonSchemaNode[];
}

interface ShapeOfValues {
  outputSchema: string;
  comparators: unknown;
}

/**
 * Checks values expected from an answer, such as the ones a person accepted: the output shape of
 * the major version, where every field may be left out except the key of a keyed list item. The
 * error names a path, never a value.
 */
export function toolsCheckAgentValues(
  values: unknown,
  { outputSchema, comparators }: ShapeOfValues,
) {
  const { listKeys } = comparators as { listKeys: Record<string, string[]> };
  const cacheKey = JSON.stringify([outputSchema, listKeys]);
  let validate = validators.get(cacheKey);
  if (!validate) {
    validate = ajv.compile(partial(JSON.parse(outputSchema) as JsonSchemaNode, listKeys, ''));
    validators.set(cacheKey, validate);
  }

  if (!validate(values)) {
    throw new ToolsAgentRunError('INVALID_VALUES', describe(validate.errors![0]));
  }
}

// The same walk as `toolsAgentOutputPaths`, which names the paths a list key has.
function partial(
  node: JsonSchemaNode,
  listKeys: Record<string, string[]>,
  path: string,
  required: string[] = [],
): JsonSchemaNode {
  const { properties, items, anyOf } = node;

  return {
    ...node,
    ...(node.required && { required }),
    ...(anyOf && { anyOf: anyOf.map((branch) => partial(branch, listKeys, path, required)) }),
    ...(properties && {
      properties: Object.fromEntries(
        Object.entries(properties).map(([name, child]) => [
          name,
          partial(child, listKeys, path ? `${path}.${name}` : name),
        ]),
      ),
    }),
    ...(items && {
      items: partial(
        items,
        listKeys,
        `${path}[]`,
        Object.hasOwn(listKeys, path) ? listKeys[path] : [],
      ),
    }),
  };
}

// A name the agent does not have is reported: it is what the person has to correct.
function describe({ instancePath, keyword, params }: ErrorObject): string {
  const segments = instancePath.split('/').slice(1);
  if (keyword === 'required') segments.push(params.missingProperty as string);
  if (keyword === 'additionalProperties') segments.push(params.additionalProperty as string);
  const path = segments.reduce(
    (all, segment) =>
      /^\d+$/.test(segment) ? `${all}[${segment}]` : all ? `${all}.${segment}` : segment,
    '',
  );
  const problem =
    keyword === 'additionalProperties'
      ? 'is not a field of the agent'
      : keyword === 'required'
        ? 'is required'
        : `does not match the output shape (${keyword})`;

  return `The value at "${path || '(root)'}" ${problem}`;
}
