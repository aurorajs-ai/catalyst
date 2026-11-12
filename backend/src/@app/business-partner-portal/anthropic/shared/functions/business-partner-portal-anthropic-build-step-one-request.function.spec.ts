import { BusinessPartnerPortalInvoiceOcrUnrecoverableError } from '@app/business-partner-portal/shared/index.js';

import {
  BUSINESS_PARTNER_PORTAL_STEP_ONE_PROMPT_VERSION,
  businessPartnerPortalAnthropicBuildStepOneRequest,
} from './business-partner-portal-anthropic-build-step-one-request.function.js';

const MODEL = 'claude-fictitious-model';
const CONTENT = Buffer.from('fictitious document bytes');

const build = (
  mediaType = 'application/pdf',
  extraFieldNames: readonly string[] = [],
  model = MODEL,
) =>
  businessPartnerPortalAnthropicBuildStepOneRequest(
    { content: CONTENT, mediaType, extraFieldNames },
    model,
  );

const firstUserBlocks = (request: ReturnType<typeof build>) => {
  const content = request.messages[0]!.content;
  if (typeof content === 'string') {
    throw new Error('Expected block content');
  }
  return content;
};

const userText = (request: ReturnType<typeof build>): string => {
  const block = firstUserBlocks(request).find((item) => item.type === 'text');
  if (!block || block.type !== 'text') {
    throw new Error('Expected a text block');
  }
  return block.text;
};

describe('businessPartnerPortalAnthropicBuildStepOneRequest', () => {
  it('names the version of the prompt', () => {
    expect(BUSINESS_PARTNER_PORTAL_STEP_ONE_PROMPT_VERSION).toBe('step-one-3');
  });

  it('uses the given model, the measured parameters and a JSON schema output with high effort', () => {
    const request = build();

    expect(request.model).toBe(MODEL);
    expect(request.max_tokens).toBe(32000);
    expect(request.output_config?.effort).toBe('high');
    expect(request.output_config?.format?.type).toBe('json_schema');
  });

  it('sends a PDF as a base64 document block', () => {
    const [block] = firstUserBlocks(build('application/pdf'));

    expect(block).toEqual({
      type: 'document',
      source: { type: 'base64', media_type: 'application/pdf', data: CONTENT.toString('base64') },
    });
  });

  it.each(['image/png', 'image/jpeg', 'image/webp', 'image/gif'])(
    'sends %s as a base64 image block',
    (type) => {
      const [block] = firstUserBlocks(build(type));

      expect(block).toEqual({
        type: 'image',
        source: { type: 'base64', media_type: type, data: CONTENT.toString('base64') },
      });
    },
  );

  it('rejects a media type the provider cannot read with a code retrying cannot fix', () => {
    expect(() => build('text/plain')).toThrow(BusinessPartnerPortalInvoiceOcrUnrecoverableError);
    expect(() => build('text/plain')).toThrow(/text\/plain/);
    try {
      build('text/plain');
    } catch (error) {
      expect((error as BusinessPartnerPortalInvoiceOcrUnrecoverableError).code).toBe(
        'UNSUPPORTED_MEDIA_TYPE',
      );
    }
  });

  it('lists every requested extra field name, with no limit, and restricts the schema to them', () => {
    const names = Array.from({ length: 21 }, (_, index) => `field${index + 1}`);
    const request = build('application/pdf', names);

    const text = userText(request);
    for (const name of names) {
      expect(text).toContain(name);
    }

    const schema = request.output_config?.format as { schema: Record<string, any> };
    expect(schema.schema.properties.extraFields.items.properties.name.enum).toEqual(names);
  });

  it('asks for no extra field when none is requested', () => {
    const request = build('application/pdf', []);

    expect(userText(request)).not.toMatch(/extra field/i);
    const schema = request.output_config?.format as { schema: Record<string, any> };
    expect(schema.schema.properties.extraFields).toBeUndefined();
  });

  it('has no header discount nor amount due in the answer schema', () => {
    const schema = JSON.stringify(build('application/pdf', ['a']).output_config?.format);

    expect(schema).not.toContain('discountAmount');
    expect(schema).not.toContain('amountDue');
    expect(schema).toContain('taxBreakdown');
    expect(schema).toContain('reviewReason');
  });

  it('constrains every date of the answer to an ISO calendar date, so the schema never lets another format through', () => {
    const schema = (build().output_config?.format as { schema: Record<string, any> }).schema;
    const header = schema.properties.header.properties;

    for (const field of ['invoiceDate', 'dueDate']) {
      expect(header[field].anyOf).toContainEqual({ type: 'string', format: 'date' });
      expect(header[field].anyOf).toContainEqual({ type: 'null' });
    }
  });

  it('instructs the model to read a commission as a negative line and keep the printed summary', () => {
    const system = String(build().system);

    expect(system).toContain('negative amount');
    expect(system).toContain('Never report it as a separate discount');
    expect(system).toContain('taxBreakdown');
    expect(system).toContain('needsReview');
  });
});
