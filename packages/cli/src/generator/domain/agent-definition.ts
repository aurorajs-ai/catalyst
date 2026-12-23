/** What the backend needs from a validated `.agent` file, derived by field path. */
import crypto from 'node:crypto';

import type {
  ToolsAgentInputField,
  ToolsAgentInputFields,
} from './tools-check-agent-template.function.ts';

import {
  type AgentAlternative,
  type AgentComparatorName,
  type AgentFile,
  type AgentOutputField,
  type AgentOutputFields,
  alternativesOf,
} from './agent-file.ts';

export interface AgentComparator {
  compare: AgentComparatorName;
  tolerance?: number;
}

export interface AgentDefinition {
  /** JSON Schema as text: the order of its keys is the order in which the model answers. */
  outputSchema: string;
  shapeHash: string;
  descriptions: Record<string, string>;
  comparators: {
    fields: Record<string, AgentComparator>;
    listKeys: Record<string, string[]>;
  };
  notStored: { input: string[]; output: string[] };
}

export function deriveAgentDefinition(agent: AgentFile): AgentDefinition {
  const definition: AgentDefinition = {
    comparators: { fields: {}, listKeys: {} },
    descriptions: {},
    notStored: { input: [], output: [] },
    outputSchema: JSON.stringify(objectSchema(agent.output)),
    shapeHash: hashShape(agent),
  };

  walk(agent.input, '', (field, path) => {
    if (field.stored === false) definition.notStored.input.push(path);
  });
  walk(agent.output, '', (field: AgentOutputField, path) => {
    if (field.stored === false) definition.notStored.output.push(path);
    if (field.description) definition.descriptions[path] = field.description;
    if (field.key) definition.comparators.listKeys[path] = field.key;
    if (field.compare) {
      const { compare, tolerance } = field;
      definition.comparators.fields[path] =
        tolerance === undefined ? { compare } : { compare, tolerance };
    }
  });

  return definition;
}

/** Visits every field and every list item with its path: `header.total`, `lines[].amount`. */
function walk<Field extends { fields?: Record<string, Field>; items?: Field }>(
  fields: Record<string, Field>,
  prefix: string,
  visit: (field: Field, path: string) => void,
): void {
  const enter = (field: Field, path: string): void => {
    visit(field, path);
    if (field.fields) walk(field.fields, `${path}.`, visit);
    if (field.items) enter(field.items, `${path}[]`);
  };

  for (const [name, field] of Object.entries(fields))
    enter(field, `${prefix}${name}`);
}

function objectSchema(fields: AgentOutputFields): object {
  return {
    type: 'object',
    additionalProperties: false,
    required: Object.keys(fields),
    properties: Object.fromEntries(
      Object.entries(fields).map(([name, field]) => [name, fieldSchema(field)]),
    ),
  };
}

// Descriptions are left out: they are content, and a version can change them.
function fieldSchema(field: AgentOutputField): object {
  if (field.anyOf)
    return { anyOf: field.anyOf.map((branch) => typeSchema(branch)) };
  if (Array.isArray(field.type))
    return { type: field.type.map((type) => jsonType(type)) };

  const schema = typeSchema(field as AgentAlternative);
  return field.nullable ? { anyOf: [schema, { type: 'null' }] } : schema;
}

function typeSchema(value: AgentAlternative): object {
  if (value.type === 'object')
    return objectSchema(value.fields as AgentOutputFields);
  if (value.type === 'list') {
    return {
      type: 'array',
      items: fieldSchema(value.items as AgentOutputField),
    };
  }

  const type = jsonType(value.type);
  return value.enum ? { type, enum: value.enum } : { type };
}

function jsonType(type: string): string {
  return type === 'text' ? 'string' : type;
}

// Shape is what the code receives: names, types, required, nullable and enum values. The three
// ways to write a union are one shape, and the order of declaration is not part of it.
function hashShape(agent: AgentFile): string {
  const shape = stringifySorted({
    input: inputShape(agent.input),
    output: outputShape(agent.output),
  });

  return crypto.createHash('sha256').update(shape).digest('hex');
}

function inputShape(fields: ToolsAgentInputFields): object {
  return Object.fromEntries(
    Object.entries(fields).map(([name, field]) => [
      name,
      { required: field.required !== false, value: inputValueShape(field) },
    ]),
  );
}

function inputValueShape(field: ToolsAgentInputField): string[] {
  const own = stringifySorted({
    enum: field.enum && [...field.enum].sort(),
    fields: field.fields && inputShape(field.fields),
    items: field.items && inputValueShape(field.items),
    type: field.type,
  });

  return sortedSet(
    field.nullable ? [own, stringifySorted({ type: 'null' })] : [own],
  );
}

function outputShape(fields: AgentOutputFields): object {
  return Object.fromEntries(
    Object.entries(fields).map(([name, field]) => [
      name,
      outputValueShape(field),
    ]),
  );
}

function outputValueShape(field: AgentOutputField): string[] {
  return sortedSet(
    alternativesOf(field).map((value) =>
      stringifySorted({
        enum: value.enum && [...value.enum].sort(),
        fields: value.fields && outputShape(value.fields as AgentOutputFields),
        items: value.items && outputValueShape(value.items as AgentOutputField),
        type: value.type,
      }),
    ),
  );
}

function sortedSet(values: string[]): string[] {
  return [...new Set(values)].sort();
}

function stringifySorted(value: unknown): string {
  return JSON.stringify(value, (_key, node: unknown) =>
    node !== null && typeof node === 'object' && !Array.isArray(node)
      ? Object.fromEntries(
          Object.entries(node).sort(([a], [b]) => (a < b ? -1 : 1)),
        )
      : node,
  );
}
