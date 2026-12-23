import {
  BUSINESS_PARTNER_PORTAL_INVOICE_FIELDS_AGENT,
  BUSINESS_PARTNER_PORTAL_INVOICE_REVIEW_AGENT,
  BUSINESS_PARTNER_PORTAL_INVOICE_STEP_ONE_AGENT,
} from '@app/business-partner-portal/agents/index.js';
import {
  businessPartnerPortalToStepOneAgentInput,
  businessPartnerPortalToStepTwoAgentInput,
} from '@app/business-partner-portal/agents/shared/index.js';
import { toolsBuildAgentProviderRequest } from '@app/tools/agent/shared/functions/tools-build-agent-provider-request.function.js';
import { ToolsAnthropicAgentProviderService } from '@app/tools/anthropic/index.js';
import type { ToolsAgentDefinition } from '@bridges/tools/agent/index.js';
import { readFileSync } from 'node:fs';

type Json = Record<string, any>;

const read = (name: string): Json =>
  JSON.parse(readFileSync(new URL(`./${name}.json`, import.meta.url), 'utf8'));

/** The request the anthropic adapter sends for the version `1.0` of a definition. */
async function emit(
  definition: ToolsAgentDefinition<any, any>,
  input: unknown,
  model: string,
): Promise<Json> {
  let sent: Json = {};
  const provider = new ToolsAnthropicAgentProviderService({
    createFetch: () => async (_url: unknown, init?: RequestInit) => {
      sent = JSON.parse(init!.body as string);
      return new Response('{}', { status: 400, headers: { 'x-should-retry': 'false' } });
    },
  } as never);
  const { content, outputSchema, notStored } = definition;
  const { request } = toolsBuildAgentProviderRequest({
    major: { inputDefinition: definition.input, outputSchema, notStored } as never,
    version: { ...content, model } as never,
    input,
    providers: [provider],
  });

  await provider.generate(request).catch(() => undefined);
  // `stream` is how the call is made, not part of the frozen request.
  delete sent.stream;

  return sent;
}

// The only difference admitted: where the `description` text sits inside a schema node. Every other
// key, a property named `description` included, keeps its place: the order in which the model answers.
const canonical = (request: Json): string =>
  JSON.stringify(request, (_key, node: unknown) => {
    if (typeof node !== 'object' || node === null) return node;
    if (typeof (node as Json).description !== 'string') return node;
    const { description, ...rest } = node as Json;

    return { ...rest, description };
  });

const documentOf = ({ mediaType, contentBase64 }: Json): Json => ({
  mediaType,
  content: Buffer.from(contentBase64, 'base64'),
});

describe('agent provider parity: business partner portal', () => {
  const original = process.env['ANTHROPIC_API_KEY'];

  beforeAll(() => {
    process.env['ANTHROPIC_API_KEY'] = 'sk-fictitious';
  });

  afterAll(() => {
    if (original === undefined) delete process.env['ANTHROPIC_API_KEY'];
    else process.env['ANTHROPIC_API_KEY'] = original;
  });

  it.each(['pdf-bare', 'pdf-extra-fields', 'image-legal-entity-tin', 'image-extra-fields-and-tin'])(
    'emits the frozen request of step-one/%s',
    async (name) => {
      const { model, document, ...rest } = read(`step-one/${name}.input`);
      const input = businessPartnerPortalToStepOneAgentInput({
        ...documentOf(document),
        ...rest,
        documentReference: 'document-id',
      } as never);

      const sent = await emit(BUSINESS_PARTNER_PORTAL_INVOICE_STEP_ONE_AGENT, input, model);

      expect(canonical(sent)).toBe(canonical(read(`step-one/${name}.request`)));
    },
  );

  it.each([
    'profile-all-fields',
    'profile-empty',
    'review-with-catalog',
    'review-without-catalog',
    'review-empty-catalog',
  ])('emits the frozen request of step-two/%s', async (name) => {
    const { model, document, ...rest } = read(`step-two/${name}.input`);
    const request = {
      ...rest,
      document: { ...documentOf(document), reference: 'document-id' },
    } as never;
    const definition = rest.doubtReview
      ? BUSINESS_PARTNER_PORTAL_INVOICE_REVIEW_AGENT
      : BUSINESS_PARTNER_PORTAL_INVOICE_FIELDS_AGENT;

    const sent = await emit(definition, businessPartnerPortalToStepTwoAgentInput(request), model);

    expect(canonical(sent)).toBe(canonical(read(`step-two/${name}.request`)));
  });
});
