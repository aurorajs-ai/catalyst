import { toolsBuildAgentProviderRequest } from '@app/tools/agent/shared/functions/tools-build-agent-provider-request.function.js';
import { TOOLS_ASSISTANT_AGENT } from '@app/tools/agents/index.js';
import { toolsToAssistantAgentInput } from '@app/tools/agents/shared/index.js';
import { ToolsAnthropicAgentProviderService } from '@app/tools/anthropic/index.js';
import { readFileSync } from 'node:fs';

type Json = Record<string, any>;

const read = (name: string): Json =>
  JSON.parse(readFileSync(new URL(`./assistant/${name}.json`, import.meta.url), 'utf8'));

/** The request the anthropic adapter sends for version `1.0` and an input of the assistant port. */
async function emit(input: unknown, model: string): Promise<Json> {
  let sent: Json = {};
  const provider = new ToolsAnthropicAgentProviderService({
    createFetch: () => async (_url: unknown, init?: RequestInit) => {
      sent = JSON.parse(init!.body as string);
      return new Response('{}', { status: 400, headers: { 'x-should-retry': 'false' } });
    },
  } as never);
  const { content, outputSchema, notStored } = TOOLS_ASSISTANT_AGENT;
  const { request } = toolsBuildAgentProviderRequest({
    major: { inputDefinition: TOOLS_ASSISTANT_AGENT.input, outputSchema, notStored } as never,
    version: { ...content, model } as never,
    input: toolsToAssistantAgentInput(input as never),
    providers: [provider],
    capability: 'streaming',
  });

  await provider.generate(request).catch(() => undefined);
  // `stream` is how the call is made, not part of the frozen request.
  delete sent.stream;

  return sent;
}

// The only difference admitted: where the `description` text sits inside a schema node. Every other
// key keeps its place: the order in which the model answers.
const canonical = (request: Json): string =>
  JSON.stringify(request, (_key, node: unknown) => {
    if (typeof node !== 'object' || node === null) return node;
    if (typeof (node as Json).description !== 'string') return node;
    const { description, ...rest } = node as Json;

    return { ...rest, description };
  });

describe('agent provider parity: assistant version 1.0', () => {
  const original = process.env['ANTHROPIC_API_KEY'];

  beforeAll(() => {
    process.env['ANTHROPIC_API_KEY'] = 'sk-fictitious';
  });

  afterAll(() => {
    if (original === undefined) delete process.env['ANTHROPIC_API_KEY'];
    else process.env['ANTHROPIC_API_KEY'] = original;
  });

  it.each(['text-full', 'text-minimal', 'voice-full', 'voice-minimal'])(
    'emits the frozen request of %s',
    async (name) => {
      const { model, input } = read(`${name}.input`);

      expect(canonical(await emit(input, model))).toBe(canonical(read(`${name}.request`)));
    },
  );
});
