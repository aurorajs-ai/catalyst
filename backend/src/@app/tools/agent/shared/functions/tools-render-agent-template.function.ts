import Handlebars from 'handlebars';

export type ToolsAgentTemplate = (input: Record<string, unknown>) => string;

// Its own instance: a helper registered elsewhere in the process must not reach a template.
const engine = Handlebars.create();

for (const name of ['lookup', 'log', 'with']) engine.unregisterHelper(name);
// Built in too, and the only way left to declare a partial inside a template.
engine.unregisterDecorator('inline');

engine.registerHelper('eq', (left: unknown, right: unknown) => left === right);
engine.registerHelper('join', (list: unknown, separator: unknown) =>
  // Without a separator the second argument is the options object of Handlebars.
  Array.isArray(list) ? list.join(typeof separator === 'string' ? separator : ', ') : '',
);
engine.registerHelper('json', (value: unknown) => JSON.stringify(value));

const compiled = new Map<string, ToolsAgentTemplate>();

/** Compiles a message template once per content. A value is data: it is never evaluated. */
export function toolsCompileAgentTemplate(template: string): ToolsAgentTemplate {
  let render = compiled.get(template);

  if (!render) {
    const delegate = engine.compile(template, {
      noEscape: true,
      knownHelpersOnly: true,
      knownHelpers: { eq: true, join: true, json: true, lookup: false, log: false, with: false },
    });
    render = (input) =>
      delegate(input, { allowProtoPropertiesByDefault: false, allowProtoMethodsByDefault: false });
    compiled.set(template, render);
  }

  return render;
}
