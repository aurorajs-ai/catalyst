/** The TypeScript types of the input and the output of an agent, as source text. */
import type {
  ToolsAgentInputField,
  ToolsAgentInputFields,
} from './tools-check-agent-template.function.ts';

import {
  type AgentAlternative,
  type AgentOutputField,
  type AgentOutputFields,
  alternativesOf,
} from './agent-file.ts';

export function inputTypeBody(fields: ToolsAgentInputFields): string {
  const members = Object.entries(fields).map(([name, field]) => {
    const optional = field.required === false ? '?' : '';
    return `${name}${optional}: ${union(inputAlternatives(field))};`;
  });

  return `{\n${members.join('\n')}\n}`;
}

export function outputTypeBody(fields: AgentOutputFields): string {
  const members = Object.entries(fields).map(
    ([name, field]) => `${name}: ${union(outputAlternatives(field))};`,
  );

  return `{\n${members.join('\n')}\n}`;
}

function inputAlternatives(field: ToolsAgentInputField): string[] {
  const own = inputType(field);
  return field.nullable ? [...own, 'null'] : own;
}

function inputType(field: ToolsAgentInputField): string[] {
  switch (field.type) {
    case 'boolean':
    case 'number': {
      return [field.type];
    }
    case 'conversation': {
      return ['ToolsAgentMessage[]'];
    }
    case 'document': {
      return ['ToolsAgentDocument'];
    }
    case 'list': {
      return [arrayOf(inputAlternatives(field.items!))];
    }
    case 'object': {
      return [inputTypeBody(field.fields!)];
    }
    default: {
      return field.enum
        ? field.enum.map((value) => JSON.stringify(value))
        : ['string'];
    }
  }
}

function outputAlternatives(field: AgentOutputField): string[] {
  return [
    ...new Set(alternativesOf(field).flatMap((value) => outputType(value))),
  ];
}

function outputType(value: AgentAlternative): string[] {
  switch (value.type) {
    case 'boolean':
    case 'null': {
      return [value.type];
    }
    case 'integer':
    case 'number': {
      return ['number'];
    }
    case 'list': {
      return [arrayOf(outputAlternatives(value.items as AgentOutputField))];
    }
    case 'object': {
      return [outputTypeBody(value.fields as AgentOutputFields)];
    }
    default: {
      return value.enum
        ? value.enum.map((item) => JSON.stringify(item))
        : ['string'];
    }
  }
}

function union(alternatives: string[]): string {
  return alternatives.join(' | ');
}

function arrayOf(alternatives: string[]): string {
  return alternatives.length > 1
    ? `(${union(alternatives)})[]`
    : `${alternatives[0]}[]`;
}
