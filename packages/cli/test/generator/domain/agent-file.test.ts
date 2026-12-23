import { expect } from 'chai';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';

import { deriveAgentDefinition } from '../../../src/generator/domain/agent-definition.ts';
import { parseAgentFile } from '../../../src/generator/domain/agent-file.ts';

// The tests break a valid document in ways that no type would admit.
// oxlint-disable-next-line typescript/no-explicit-any
type Document = Record<string, any>;

function validDocument(): Document {
  return {
    code: 'greeter',
    content: {
      effort: 'low',
      maxTokens: 100,
      messageTemplate: 'Say hello to {{name}}',
      model: 'some-model',
      provider: 'anthropic',
      systemPrompt: 'You greet.',
    },
    input: { name: { type: 'text' } },
    major: 1,
    output: {
      greeting: { compare: 'text', description: 'The greeting', type: 'text' },
      lines: {
        items: {
          fields: {
            amount: { compare: 'number', tolerance: 0.01, type: 'number' },
            code: { compare: 'exact', type: 'text' },
          },
          type: 'object',
        },
        key: ['code'],
        type: 'list',
      },
    },
  };
}

const parse = (document: Document) =>
  parseAgentFile(YAML.stringify(document), 'greeter');

function problemsAfter(change: (document: Document) => void): string {
  const document = validDocument();
  change(document);
  const result = parse(document);
  return result.ok ? '' : result.problems.join('\n');
}

function hashAfter(change: (document: Document) => void): string {
  const document = validDocument();
  change(document);
  const result = parse(document);
  if (!result.ok) throw new Error(result.problems.join('\n'));
  return deriveAgentDefinition(result.agent).shapeHash;
}

describe('agent file validation', () => {
  it('accepts a complete file', () => {
    expect(problemsAfter(() => {})).to.equal('');
  });

  const invalid: [string, (document: Document) => void, string][] = [
    [
      'a missing major',
      (d) => delete d.major,
      'major: must be an integer of 1 or more',
    ],
    [
      'a major of zero',
      (d) => {
        d.major = 0;
      },
      'major: must be an integer of 1 or more',
    ],
    [
      'a code that is not the file name',
      (d) => {
        d.code = 'other';
      },
      'code: must equal the file name "greeter"',
    ],
    [
      'an unknown key',
      (d) => {
        d.variants = [];
      },
      'unknown key "variants"',
    ],
    [
      'a credential',
      (d) => {
        d.content.apiKey = 'x';
      },
      'content: unknown key "apiKey"',
    ],
    [
      'a missing prompt',
      (d) => delete d.content.systemPrompt,
      'content.systemPrompt: must be a non-empty text',
    ],
    [
      'an unknown comparator',
      (d) => {
        d.output.greeting.compare = 'fuzzy';
      },
      'output.greeting.compare: unknown comparator "fuzzy"',
    ],
    [
      'a missing comparator',
      (d) => delete d.output.greeting.compare,
      'output.greeting.compare: is missing',
    ],
    [
      'a missing comparator on a leaf of a list',
      (d) => delete d.output.lines.items.fields.code.compare,
      'output.lines[].code.compare: is missing',
    ],
    [
      'a comparator that the type does not admit',
      (d) => {
        d.output.greeting.compare = 'number';
      },
      'output.greeting.compare: "number" does not apply',
    ],
    [
      'a comparator on a list of objects',
      (d) => {
        d.output.lines.compare = 'exact';
      },
      'output.lines.compare: only a leaf is compared',
    ],
    [
      'a comparator on a list item',
      (d) => {
        d.output.lines.items.compare = 'exact';
      },
      'output.lines[]: unknown key "compare"',
    ],
    [
      'a number comparator without tolerance',
      (d) => delete d.output.lines.items.fields.amount.tolerance,
      'output.lines[].amount.tolerance',
    ],
    [
      'a tolerance on another comparator',
      (d) => {
        d.output.greeting.tolerance = 1;
      },
      'output.greeting.tolerance',
    ],
    [
      'a key that is not a field',
      (d) => {
        d.output.lines.key = ['nope'];
      },
      'output.lines.key: "nope" is not a scalar field',
    ],
    [
      'an unknown type',
      (d) => {
        d.output.greeting.type = 'string';
      },
      'output.greeting.type: unknown type "string"',
    ],
    [
      'an unknown input type',
      (d) => {
        d.input.name.type = 'integer';
      },
      'input.name.type: unknown type "integer"',
    ],
    [
      'an object without fields',
      (d) => {
        d.input.name = { type: 'object' };
      },
      'input.name.fields: must be a map',
    ],
    [
      'a list without items',
      (d) => {
        d.input.name = { type: 'list' };
      },
      'input.name.items: must be a map',
    ],
    [
      'a key of another type',
      (d) => {
        d.output.greeting.items = { type: 'text' };
      },
      'output.greeting: unknown key "items"',
    ],
    [
      'an enum on a number',
      (d) => {
        d.output.lines.items.fields.amount.enum = ['a'];
      },
      'enum',
    ],
    [
      'a field name that is not an identifier',
      (d) => {
        d.output['1st'] = { compare: 'exact', type: 'text' };
      },
      'output.1st: field name',
    ],
    [
      'a nested document',
      (d) => {
        d.input.name = {
          fields: { file: { type: 'document' } },
          type: 'object',
        };
      },
      'input.name.file.type: "document" is only allowed at the top level',
    ],
    [
      'a type array without quotes on null',
      (d) => {
        d.output.greeting.type = ['text', null];
      },
      "'null'",
    ],
    [
      'a template that names an unknown input',
      (d) => {
        d.content.messageTemplate = '{{surname}}';
      },
      'content.messageTemplate: unknown field "surname"',
    ],
  ];

  for (const [name, change, expected] of invalid) {
    it(`rejects ${name}`, () => {
      expect(problemsAfter(change)).to.contain(expected);
    });
  }

  it('reports every problem at once', () => {
    const problems = problemsAfter((d) => {
      delete d.major;
      d.output.greeting.compare = 'fuzzy';
    });

    expect(problems)
      .to.contain('major:')
      .and.contain('output.greeting.compare:');
  });

  it('rejects a file that is not YAML', () => {
    const result = parseAgentFile('code: [', 'greeter');

    expect(result.ok).to.equal(false);
  });
});

describe('agent shape hash', () => {
  const base = hashAfter(() => {});

  const sameShape: [string, (document: Document) => void][] = [
    [
      'a description',
      (d) => {
        d.output.greeting.description = 'Other';
      },
    ],
    [
      'a comparator',
      (d) => {
        d.output.greeting.compare = 'exact';
      },
    ],
    ['a list key', (d) => delete d.output.lines.key],
    [
      'a stored mark',
      (d) => {
        d.input.name.stored = false;
      },
    ],
    [
      'the content',
      (d) => {
        d.content.systemPrompt = 'Other';
      },
    ],
    [
      'the major number',
      (d) => {
        d.major = 2;
      },
    ],
    [
      'the order of the fields',
      (d) => {
        d.output = { lines: d.output.lines, greeting: d.output.greeting };
      },
    ],
  ];

  for (const [name, change] of sameShape) {
    it(`ignores ${name}`, () => {
      expect(hashAfter(change)).to.equal(base);
    });
  }

  const otherShape: [string, (document: Document) => void][] = [
    [
      'an input field name',
      (d) => {
        d.input = { fullName: { type: 'text' } };
        d.content.messageTemplate = '{{fullName}}';
      },
    ],
    [
      'an input type',
      (d) => {
        d.input.name.type = 'number';
      },
    ],
    [
      'an optional input',
      (d) => {
        d.input.name.required = false;
      },
    ],
    [
      'a nullable input',
      (d) => {
        d.input.name.nullable = true;
      },
    ],
    [
      'an output type',
      (d) => {
        d.output.lines.items.fields.amount.type = 'integer';
      },
    ],
    [
      'a nullable output',
      (d) => {
        d.output.greeting.nullable = true;
      },
    ],
    [
      'an enum',
      (d) => {
        d.output.greeting.enum = ['hello'];
      },
    ],
    [
      'a new output field',
      (d) => {
        d.output.more = { compare: 'exact', type: 'boolean' };
      },
    ],
  ];

  for (const [name, change] of otherShape) {
    it(`changes with ${name}`, () => {
      expect(hashAfter(change)).to.not.equal(base);
    });
  }

  it('does not tell apart the three ways to write a nullable field', () => {
    const nullable = hashAfter((d) => {
      d.output.greeting.nullable = true;
    });
    const asTypes = hashAfter((d) => {
      d.output.greeting.type = ['text', 'null'];
    });
    const asAnyOf = hashAfter((d) => {
      d.output.greeting = {
        anyOf: [{ type: 'null' }, { type: 'text' }],
        compare: 'text',
      };
    });

    expect(asTypes).to.equal(nullable);
    expect(asAnyOf).to.equal(nullable);
  });

  it('writes a list of types with the names of JSON Schema', () => {
    const document = validDocument();
    document.output.greeting.type = ['text', 'null'];
    const result = parse(document);
    if (!result.ok) throw new Error(result.problems.join('\n'));

    const schema = JSON.parse(
      deriveAgentDefinition(result.agent).outputSchema,
    ) as Document;

    expect(schema.properties.greeting).to.deep.equal({
      type: ['string', 'null'],
    });
  });
});

describe('agent derived definition', () => {
  it('splits descriptions, comparators, list keys and not stored fields by path', () => {
    const document = validDocument();
    document.input.name.stored = false;
    document.output.lines.items.fields.amount.stored = false;
    const result = parse(document);
    if (!result.ok) throw new Error(result.problems.join('\n'));
    const definition = deriveAgentDefinition(result.agent);

    expect(definition.descriptions).to.deep.equal({ greeting: 'The greeting' });
    expect(definition.comparators).to.deep.equal({
      fields: {
        greeting: { compare: 'text' },
        'lines[].amount': { compare: 'number', tolerance: 0.01 },
        'lines[].code': { compare: 'exact' },
      },
      listKeys: { lines: ['code'] },
    });
    expect(definition.notStored).to.deep.equal({
      input: ['name'],
      output: ['lines[].amount'],
    });
    expect(definition.outputSchema).to.not.contain('The greeting');
  });
});

// The version 1.0 of each migrated agent must send the schema of the frozen request.
describe('agent output schema against the frozen requests', () => {
  const backend = '../../../../../backend/src/@app/';
  const agents = [
    [
      'invoice-step-one',
      'business-partner-portal/agents/testing/step-one/pdf-extra-fields.request.json',
    ],
    [
      'invoice-fields',
      'business-partner-portal/agents/testing/step-two/profile-all-fields.request.json',
    ],
    [
      'invoice-review',
      'business-partner-portal/agents/testing/step-two/review-with-catalog.request.json',
    ],
    ['assistant', 'tools/agents/testing/assistant/text-full.request.json'],
  ];
  const read = (path: string) =>
    readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8');

  for (const [code, request] of agents) {
    it(`emits the schema of ${code}`, () => {
      const result = parseAgentFile(
        read(`./__fixtures__/agents/${code}.agent`),
        code,
      );
      if (!result.ok) throw new Error(result.problems.join('\n'));
      const definition = deriveAgentDefinition(result.agent);
      const schema = JSON.parse(definition.outputSchema) as Document;
      for (const [path, description] of Object.entries(
        definition.descriptions,
      )) {
        nodeAt(schema, path).description = description;
      }

      const frozen = JSON.parse(read(backend + request)).output_config.format
        .schema;

      expect(ordered(schema)).to.equal(ordered(frozen));
    });
  }

  /** The node of a `header.total` or `lines[].amount` path, through the nullable wrapper. */
  function nodeAt(schema: Document, path: string): Document {
    let node = schema;
    for (const segment of path.split('.')) {
      const [name, ...lists] = segment.split('[]');
      node = objectOf(node).properties[name];
      for (let index = 0; index < lists.length; index++) node = node.items;
    }
    return node;
  }

  function objectOf(node: Document): Document {
    return node.anyOf
      ? node.anyOf.find((branch: Document) => branch.properties)
      : node;
  }

  /**
   * Strict on everything, order included (`properties`, `required`, `enum`, `anyOf`), except the
   * order of the keywords inside one schema node.
   */
  function ordered(node: unknown, isNameMap = false): string {
    if (Array.isArray(node))
      return `[${node.map((item) => ordered(item)).join(',')}]`;
    if (node === null || typeof node !== 'object') return JSON.stringify(node);
    const keys = Object.keys(node);
    if (!isNameMap) keys.sort();
    return `{${keys.map((key) => `${key}:${ordered((node as Document)[key], !isNameMap && key === 'properties')}`).join(',')}}`;
  }
});
