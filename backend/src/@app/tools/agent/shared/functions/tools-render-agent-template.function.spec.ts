import { toolsCompileAgentTemplate } from './tools-render-agent-template.function.js';

const render = (template: string, input: Record<string, unknown> = {}) =>
  toolsCompileAgentTemplate(template)(input);

describe('toolsCompileAgentTemplate', () => {
  it('iterates a list and tests conditions', () => {
    const template =
      '{{#each fields}}- {{code}}{{#if hint}}: {{hint}}{{/if}}{{#unless hint}} (none){{/unless}}\n{{/each}}';

    expect(
      render(template, { fields: [{ code: 'a', hint: 'x' }, { code: 'b' }, { code: 'c' }] }),
    ).toBe('- a: x\n- b (none)\n- c (none)\n');
  });

  it('inserts a value as it is, without escaping or evaluating it', () => {
    expect(render('{{body}}', { body: '<b>"&"</b> {{secret}}', secret: 'no' })).toBe(
      '<b>"&"</b> {{secret}}',
    );
  });

  it('has the helpers eq, join and json', () => {
    const input = { mode: 'voice', tags: ['a', 'b'], meta: { n: 1 } };

    expect(
      render(
        '{{#if (eq mode "voice")}}spoken{{else}}typed{{/if}} {{join tags}} {{join tags " | "}} {{json meta}}',
        input,
      ),
    ).toBe('spoken a, b a | b {"n":1}');
  });

  it.each(['{{lookup this "a"}}', '{{#with meta}}x{{/with}}', '{{log "x"}}', '{{upper a}}'])(
    'refuses the helper of %s',
    (template) => {
      expect(() => render(template, { a: 'a', meta: {} })).toThrow();
    },
  );

  it.each(['{{> footer}}', '{{#*inline "p"}}x{{/inline}}{{> p}}'])(
    'refuses the partial of %s',
    (template) => {
      expect(() => render(template, {})).toThrow();
    },
  );

  it('does not reach the prototype of a value', () => {
    expect(render('[{{a.constructor.name}}][{{__proto__}}]', { a: 'text' })).toBe('[][]');
  });

  it('compiles the same content once', () => {
    expect(toolsCompileAgentTemplate('{{a}}')).toBe(toolsCompileAgentTemplate('{{a}}'));
  });
});
