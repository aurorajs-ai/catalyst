import {
  BusinessPartnerPortalInvoiceOcrInvalidRequestError,
  type BusinessPartnerPortalInvoiceOcrInput,
} from '@app/business-partner-portal/shared/index.js';

import { BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_ONE_ANSWER_JSON_SCHEMA } from '../types/index.js';
import {
  BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_ONE_PROMPT_VERSION,
  businessPartnerPortalAnthropicBuildStepOneRequest,
} from './business-partner-portal-anthropic-build-step-one-request.function.js';

const CONTENT = Buffer.from('%PDF-1.7 fictitious bytes');
const MODEL = 'claude-fictitious-model';

const input = (
  overrides: Partial<BusinessPartnerPortalInvoiceOcrInput> = {},
): BusinessPartnerPortalInvoiceOcrInput => ({
  content: CONTENT,
  mediaType: 'application/pdf',
  extraFieldNames: [],
  legalEntityTin: null,
  ...overrides,
});

const build = (overrides: Partial<BusinessPartnerPortalInvoiceOcrInput> = {}) =>
  businessPartnerPortalAnthropicBuildStepOneRequest(input(overrides), MODEL);

const userContent = (built: ReturnType<typeof build>) => {
  const [message] = built.messages;
  if (!message || typeof message.content === 'string') {
    throw new Error('Expected one user message with content blocks');
  }
  return message.content;
};

const userText = (built: ReturnType<typeof build>): string => {
  const block = userContent(built)[1];
  if (!block || block.type !== 'text') {
    throw new Error('Expected a text block after the document');
  }
  return block.text;
};

describe('businessPartnerPortalAnthropicBuildStepOneRequest', () => {
  it('sends a PDF as a base64 document block first, with the requested model', () => {
    const built = build();

    expect(built.model).toBe(MODEL);
    expect(userContent(built)[0]).toEqual({
      type: 'document',
      source: { type: 'base64', media_type: 'application/pdf', data: CONTENT.toString('base64') },
    });
  });

  it.each(['image/png', 'image/jpeg', 'image/webp', 'image/gif'])(
    'sends %s as an image block',
    (mediaType) => {
      expect(userContent(build({ mediaType }))[0]).toEqual({
        type: 'image',
        source: { type: 'base64', media_type: mediaType, data: CONTENT.toString('base64') },
      });
    },
  );

  it('rejects a media type the provider cannot read before any call', () => {
    expect(() => build({ mediaType: 'application/zip' })).toThrow(
      BusinessPartnerPortalInvoiceOcrInvalidRequestError,
    );
  });

  it('asks the measured structured output: schema, high effort and the large token budget', () => {
    const built = build();

    expect(built.output_config).toEqual({
      format: {
        type: 'json_schema',
        schema: BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_ONE_ANSWER_JSON_SCHEMA,
      },
      effort: 'high',
    });
    expect(built.max_tokens).toBe(32000);
  });

  it('asks for a global commission or discount as a negative line with its own tax', () => {
    const system = String(build().system);

    expect(system).toMatch(/negative/i);
    expect(system).toMatch(/commission/i);
  });

  it('asks for a deducted advance or deposit as one more negative line, never to leave it out', () => {
    const system = String(build().system);

    expect(system).toMatch(/advance or deposit[^.]*one more entry of lines[^.]*NEGATIVE/);
    expect(system).not.toMatch(/leave it out of lines/i);
  });

  it('asks for one entry per distinct printed line with its printedCount (BR-BPP-SUPPLIER-DOCUMENT-036)', () => {
    const system = String(build().system);

    expect(system).toMatch(/one entry per DISTINCT printed line/);
    expect(system).toMatch(
      /identical \(same description, quantity, unitPrice, amount and taxRate\)[^.]*ONE entry with printedCount set to how many times that line is printed in the whole document/,
    );
    expect(system).toMatch(/printed once has printedCount 1/);
    expect(system).toMatch(/discount, commission, advance or deposit entry has printedCount 1/);
    expect(system).not.toMatch(/one entry per printed line/);
  });

  it('keeps the global discount instruction beside the distinct-line rule (BR-BPP-SUPPLIER-DOCUMENT-036)', () => {
    expect(String(build().system)).toMatch(
      /A global discount or commission deducted from the invoice is one more entry of lines/,
    );
  });

  it('requires printedCount as an integer on every line of the schema (BR-BPP-SUPPLIER-DOCUMENT-036)', () => {
    const lines = BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_ONE_ANSWER_JSON_SCHEMA.properties as {
      lines: {
        description: string;
        items: { required: string[]; properties: Record<string, unknown> };
      };
    };

    expect(lines.lines.items.required).toContain('printedCount');
    expect(lines.lines.items.properties.printedCount).toMatchObject({ type: 'integer' });
    expect(lines.lines.description).toMatch(/distinct printed line, with printedCount/);
  });

  it('keeps the system prompt fixed whatever the document, so it can be cached', () => {
    expect(build({ extraFieldNames: ['locator'], legalEntityTin: 'B1' }).system).toBe(
      build().system,
    );
  });

  it('lists the extra fields to look for', () => {
    const text = userText(build({ extraFieldNames: ['agencyCode', 'locator'] }));

    expect(text).toContain('agencyCode');
    expect(text).toContain('locator');
  });

  it('says there are no extra fields when none is asked', () => {
    expect(userText(build())).toMatch(/no extra fields/i);
  });

  it('gives the tax id of our own company so it is never read as the supplier', () => {
    expect(userText(build({ legalEntityTin: 'A87654321' }))).toContain('A87654321');
    expect(userText(build({ legalEntityTin: null }))).not.toMatch(/our company/i);
  });

  it('tells the model a customer tax id different from ours is no reason for needsReview (BR-BPP-SUPPLIER-DOCUMENT-032)', () => {
    const text = userText(build({ legalEntityTin: 'A84523505' }));

    expect(text).toMatch(
      /customer tax id[^.]*differ[^.]*not a reason[^.]*classification\.needsReview/i,
    );
    expect(text).toMatch(/code compares/i);
  });

  it('does not send the needsReview instruction without the tax id of our company (BR-BPP-SUPPLIER-DOCUMENT-032)', () => {
    expect(userText(build({ legalEntityTin: null }))).not.toMatch(/needsReview/);
  });

  it('does not teach the model the country prefix rule (BR-BPP-SUPPLIER-DOCUMENT-032)', () => {
    expect(userText(build({ legalEntityTin: 'A84523505' }))).not.toMatch(/prefix|country/i);
  });

  it('asks for the kind of each tax summary row, so a withholding or surcharge is not a base', () => {
    const system = String(build().system);

    expect(system).toContain('WITHHOLDING');
    expect(system).toContain('EQUIVALENCE_SURCHARGE');
    expect(JSON.stringify(BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_ONE_ANSWER_JSON_SCHEMA)).toContain(
      '"enum":["TAX","WITHHOLDING","EQUIVALENCE_SURCHARGE"]',
    );
  });

  it('still asks for needsReview when the printed figures do not reconcile (BR-BPP-SUPPLIER-DOCUMENT-034)', () => {
    expect(String(build().system)).toMatch(
      /classification\.needsReview to true when the printed figures do not reconcile/,
    );
  });

  it('tells the model a rounding difference in a tax or a sum is no reason for needsReview (BR-BPP-SUPPLIER-DOCUMENT-034)', () => {
    const system = String(build().system);

    expect(system).toMatch(
      /only comes from rounding[^.]*cents[^.]*not a reason for classification\.needsReview/i,
    );
    expect(system).toMatch(/rounding[^.]*many lines/i);
  });

  it('tells the model tax-inclusive lines that add up to the total are no reason for needsReview (BR-BPP-SUPPLIER-DOCUMENT-034)', () => {
    expect(String(build().system)).toMatch(
      /tax included[^.]*add up to the total[^.]*taxable base plus the tax equals the total[^.]*not a reason for classification\.needsReview/i,
    );
  });

  it('assigns the tax of a line that prints none by the nature of the charge (BR-BPP-SUPPLIER-DOCUMENT-035)', () => {
    const system = String(build().system);

    expect(system).toMatch(
      /do not print a tax rate[\s\S]{0,60}summary prints an (exempt|excluded)[\s\S]{0,120}nature of the charge/i,
    );
    expect(system).toMatch(/penalty[^.]*cancellation[^.]*no-show[^.]*tourist tax/i);
    expect(system).toMatch(/no rate|null[^.]*taxRate|taxRate[^.]*null/i);
    expect(system).toMatch(/never the rate of the accommodation/i);
  });

  it('pins the prompt version recorded in every reading', () => {
    expect(BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_ONE_PROMPT_VERSION).toBe('step-one-v10');
  });

  // The API rejects a schema with more than 16 parameters that use anyOf or a type array (400).
  it('keeps the union-typed parameters of the schema within the limit of the API', () => {
    const unions = JSON.stringify(
      BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_ONE_ANSWER_JSON_SCHEMA,
    ).match(/"anyOf"|"type":\[/g);

    expect(unions?.length ?? 0).toBeLessThanOrEqual(16);
  });

  it('exposes the prompt version that every reading records', () => {
    expect(BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_ONE_PROMPT_VERSION).toMatch(/^step-one-v\d+$/);
  });
});
