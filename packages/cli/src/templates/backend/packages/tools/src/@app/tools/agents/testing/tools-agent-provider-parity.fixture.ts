/**
 * Rebuilds a frozen provider request from a version content: the prompt, the schema split into its
 * text and its descriptions, and the message. No prompt text is written by hand.
 */
import {
  toolsBuildAgentOutputSchema,
  toolsCompileAgentTemplate,
} from '@app/tools/agent/shared/functions/index.js';
import { ToolsAnthropicAgentProviderService } from '@app/tools/anthropic/index.js';
import { readFileSync } from 'node:fs';

type Json = Record<string, any>;

/** The schema without descriptions, and the descriptions by their path. */
function split(schema: Json): { text: string; descriptions: Record<string, string> } {
  const descriptions: Record<string, string> = {};
  const enter = (node: Json, path: string): void => {
    if (typeof node.description === 'string') {
      descriptions[path] = node.description;
      delete node.description;
    }
    for (const branch of node.anyOf ?? [node]) {
      if (branch !== node) enter(branch, path);
      for (const [name, child] of Object.entries<Json>(branch.properties ?? {})) {
        enter(child, path ? `${path}.${name}` : name);
      }
      if (branch.items) enter(branch.items, `${path}[]`);
    }
  };
  const copy = structuredClone(schema);
  enter(copy, '');

  return { text: JSON.stringify(copy), descriptions };
}

export async function toolsEmitFrozenRequest(file: URL): Promise<{ frozen: Json; sent: Json }> {
  const frozen: Json = JSON.parse(readFileSync(file, 'utf8'));
  const history = frozen.messages.slice(0, -1);
  const { content } = frozen.messages.at(-1);
  const blocks: Json[] = typeof content === 'string' ? [{ type: 'text', text: content }] : content;
  const { text, descriptions } = split(frozen.output_config.format.schema);

  let sent: Json = {};
  const adapter = new ToolsAnthropicAgentProviderService({
    createFetch: () => async (_url: unknown, init?: RequestInit) => {
      sent = JSON.parse(init!.body as string);
      return new Response('{}', { status: 400, headers: { 'x-should-retry': 'false' } });
    },
  } as never);

  await adapter
    .generate({
      model: frozen.model,
      maxTokens: frozen.max_tokens,
      effort: frozen.output_config.effort,
      system: frozen.system,
      history,
      documents: blocks
        .filter((block) => block.type !== 'text')
        .map((block) => ({
          mediaType: block.source.media_type,
          content: Buffer.from(block.source.data, 'base64'),
        })),
      text: toolsCompileAgentTemplate('{{message}}')({
        message: blocks.find((block) => block.type === 'text')!.text,
      }),
      outputSchema: toolsBuildAgentOutputSchema(text, descriptions),
    })
    .catch(() => undefined);

  // `stream` is how the call is made, not part of the frozen request.
  delete sent.stream;

  return { frozen, sent };
}

/** Every `properties` object as its key list: the order in which the model answers. */
export function toolsAnswerOrder(request: Json): string[] {
  const orders: string[] = [];
  JSON.stringify(request.output_config.format.schema, (key, value) => {
    if (key === 'properties') orders.push(Object.keys(value).join());
    return value;
  });

  return orders;
}
