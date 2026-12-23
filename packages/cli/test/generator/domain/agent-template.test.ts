import { expect } from 'chai';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import {
  findToolsAgentTemplateProblems,
  type ToolsAgentInputFields,
} from '../../../src/generator/domain/tools-check-agent-template.function.ts';

const input: ToolsAgentInputFields = {
  conversation: { type: 'conversation' },
  invoice: { type: 'document' },
  lines: {
    items: {
      fields: {
        amount: { type: 'number' },
        tags: { items: { type: 'text' }, type: 'list' },
        text: { type: 'text' },
      },
      type: 'object',
    },
    type: 'list',
  },
  question: { type: 'text' },
  screen: {
    fields: { route: { type: 'text' } },
    required: false,
    type: 'object',
  },
};

const problemsOf = (template: string): string[] =>
  findToolsAgentTemplateProblems(template, input);

describe('agent template check', () => {
  const valid: [string, string][] = [
    [
      'a top-level and a nested field',
      '{{question}} {{screen.route}} {{{question}}}',
    ],
    [
      'each over a list, with this and ../',
      '{{#each lines}}{{text}} {{this.amount}} {{../question}}{{/each}}',
    ],
    [
      'the data variables of each',
      '{{#each lines}}{{@index}}{{#if @first}}a{{/if}}{{#unless @last}},{{/unless}}{{/each}}',
    ],
    [
      'block params',
      '{{#each lines as |line i|}}{{line.text}} {{i}} {{../question}}{{#each line.tags as |tag|}}{{tag}} {{line.amount}}{{/each}}{{/each}}',
    ],
    [
      'nested each going two levels up',
      '{{#each lines}}{{#each tags}}{{this}} {{../text}} {{../../question}} {{@../index}}{{/each}}{{/each}}',
    ],
    [
      'if keeps the context, else chains included',
      '{{#if screen}}{{screen.route}}{{else if question}}{{question}}{{else}}-{{/if}}',
    ],
    [
      'the value helpers',
      '{{#if (eq question "x")}}{{join lines ", "}} {{json screen}}{{/if}}',
    ],
    [
      'the else of each in the outer context',
      '{{#each lines}}{{text}}{{else}}{{question}}{{/each}}',
    ],
    [
      'testing a document without printing it',
      '{{#if invoice}}attached{{/if}}',
    ],
  ];

  for (const [name, template] of valid) {
    it(`accepts ${name}`, () => {
      expect(problemsOf(template)).to.deep.equal([]);
    });
  }

  const invalid: [string, string, string][] = [
    ['an unknown field', '{{questio}}', 'unknown field "questio"'],
    [
      'an unknown nested field',
      '{{screen.title}}',
      'unknown field "screen.title"',
    ],
    [
      'an unknown field inside each',
      '{{#each lines}}{{total}}{{/each}}',
      'unknown field "total"',
    ],
    [
      'an outer field without ../',
      '{{#each lines}}{{question}}{{/each}}',
      'unknown field "question"',
    ],
    ['../ above the root', '{{../question}}', 'unknown field "../question"'],
    [
      'a field of a block param',
      '{{#each lines as |line|}}{{line.total}}{{/each}}',
      'unknown field "line.total"',
    ],
    ['a data variable outside each', '{{@index}}', 'unknown field "@index"'],
    [
      'an unknown data variable',
      '{{#each lines}}{{@nope}}{{/each}}',
      'unknown field "@nope"',
    ],
    [
      'a field named in a condition',
      '{{#if nope}}x{{/if}}',
      'unknown field "nope"',
    ],
    [
      'a field named in a subexpression',
      '{{#if (eq nope "x")}}y{{/if}}',
      'unknown field "nope"',
    ],
    [
      'an unknown inline helper',
      '{{upper question}}',
      'unknown helper "upper"',
    ],
    [
      'an unknown block helper',
      '{{#with screen}}{{route}}{{/with}}',
      'unknown block helper "with"',
    ],
    [
      'a section block over a field',
      '{{#screen}}{{route}}{{/screen}}',
      'unknown block helper "screen"',
    ],
    [
      'a value helper used as a block',
      '{{#eq question "x"}}y{{/eq}}',
      'unknown block helper "eq"',
    ],
    ['a block helper used inline', '{{if question}}', 'unknown helper "if"'],
    [
      'a helper without its arguments',
      '{{#each}}x{{/each}}',
      '"each" takes 1 argument',
    ],
    [
      'each over a text',
      '{{#each question}}x{{/each}}',
      '"each" needs a list, "question" is not one',
    ],
    [
      'each over the result of a helper',
      '{{#each (json lines)}}{{nope}}{{/each}}',
      '"each" needs a list field',
    ],
    ['a partial', '{{> footer}}', 'partials are not allowed'],
    [
      'a partial block',
      '{{#> layout}}x{{/layout}}',
      'partials are not allowed',
    ],
    ['a decorator', '{{* dec}}', 'decorators are not allowed'],
    [
      'a decorator block',
      '{{#* inline "a"}}x{{/inline}}',
      'decorators are not allowed',
    ],
    ['a printed document', '{{invoice}}', '"invoice" cannot be printed'],
    [
      'a document passed to json',
      '{{json invoice}}',
      '"invoice" cannot be printed',
    ],
    [
      'the whole input printed as json',
      '{{json this}}',
      '"this" cannot be printed',
    ],
    [
      'an iterated conversation',
      '{{#each conversation}}{{content}}{{/each}}',
      '"conversation" cannot be printed',
    ],
    // Handlebars reads a literal in this position as the name of a field or of a helper.
    ['a field named by a text', '{{"invoice"}}', 'a literal cannot name'],
    ['a field named by a number', '{{1}}', 'a literal cannot name'],
    [
      'a helper named by a text',
      '{{"lookup" this "invoice"}}',
      'a literal cannot name',
    ],
    [
      'a block helper named by a text',
      '{{#"if" question}}x{{/"if"}}',
      'a literal cannot name',
    ],
    [
      'a subexpression helper named by a text',
      '{{#if ("eq" question "x")}}y{{/if}}',
      'a literal cannot name',
    ],
    ['a parse error', '{{#if question}}x', 'the template does not parse'],
  ];

  for (const [name, template, expected] of invalid) {
    it(`rejects ${name}`, () => {
      expect(problemsOf(template).join('\n')).to.contain(expected);
    });
  }

  it('is byte-identical to the copy of the backend', () => {
    const read = (path: string) =>
      readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8');

    expect(
      read(
        '../../../src/generator/domain/tools-check-agent-template.function.ts',
      ),
    ).to.equal(
      read(
        '../../../../../backend/src/@app/tools/agent/shared/functions/tools-check-agent-template.function.ts',
      ),
    );
  });
});
