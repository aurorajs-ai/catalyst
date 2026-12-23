import {
  BUSINESS_PARTNER_PORTAL_INVOICE_STEP_ONE_AGENT,
  type BusinessPartnerPortalInvoiceStepOneAgentOutput,
} from '@app/business-partner-portal/agents/index.js';
import {
  BusinessPartnerPortalInvoiceOcrInvalidRequestError,
  BusinessPartnerPortalInvoiceOcrService,
  type BusinessPartnerPortalInvoiceOcrInput,
} from '@app/business-partner-portal/shared/index.js';
import { ToolsAgentRunError, type ToolsAgentRunErrorCode } from '@bridges/tools/agent/index.js';

import { BusinessPartnerPortalAgentInvoiceOcrService } from './business-partner-portal-agent-invoice-ocr.service.js';

const output: BusinessPartnerPortalInvoiceStepOneAgentOutput = {
  classification: { isInvoice: true, needsReview: false, reviewReason: '' },
  header: {
    supplierTaxId: 'B12345678',
    supplierName: 'Acme SL',
    supplierAddress: null,
    customerTaxId: '',
    invoiceNumber: 'F-1',
    invoiceDate: '2026-01-31',
    dueDate: '',
    paymentTerms: '',
    currencyCode: 'EUR',
    subtotal: 100,
    totalTax: 21,
    total: 121,
  },
  lines: [],
  taxes: [],
  extraFields: [],
};

const input: BusinessPartnerPortalInvoiceOcrInput = {
  content: Buffer.from('fictitious document bytes'),
  mediaType: 'application/pdf',
  documentReference: 'document-1',
  extraFieldNames: ['locator'],
  legalEntityTin: 'B00000000',
};

describe('BusinessPartnerPortalAgentInvoiceOcrService', () => {
  const runner = { run: vi.fn() };
  const service = () => new BusinessPartnerPortalAgentInvoiceOcrService(runner as never);

  beforeEach(() => {
    runner.run.mockReset();
    runner.run.mockResolvedValue({
      output,
      model: 'model-that-answered',
      version: { id: 'version-id', number: '1.2' },
      runId: 'run-1',
      usage: { inputTokens: 1, outputTokens: 2 },
    });
  });

  it('is the OCR port', () => {
    expect(service()).toBeInstanceOf(BusinessPartnerPortalInvoiceOcrService);
  });

  it('runs invoice-step-one with the document, its reference and the portal values', async () => {
    await service().analyze(input);

    expect(runner.run).toHaveBeenCalledExactlyOnceWith(
      BUSINESS_PARTNER_PORTAL_INVOICE_STEP_ONE_AGENT,
      {
        document: { content: input.content, mediaType: 'application/pdf', reference: 'document-1' },
        extraFieldNames: ['locator'],
        legalEntityTin: 'B00000000',
      },
    );
  });

  it('answers the mapped reading with the agent, its version, the run and the model', async () => {
    const result = await service().analyze(input);

    expect(result.header).toMatchObject({ invoiceNumber: 'F-1', dueDate: null });
    expect(result.reading).toStrictEqual({
      agent: 'invoice-step-one',
      version: '1.2',
      runId: 'run-1',
      model: 'model-that-answered',
    });
  });

  const failWith = async (code: ToolsAgentRunErrorCode, message: string) => {
    runner.run.mockRejectedValue(new ToolsAgentRunError(code, message));

    return service()
      .analyze(input)
      .then(
        () => {
          throw new Error('Expected the call to reject');
        },
        (error: Error) => error,
      );
  };

  it.each([
    ['MISSING_CONFIGURATION', 'The environment variable ANTHROPIC_API_KEY has no value'],
    ['MONTHLY_LIMIT_REACHED', 'The agent reached its monthly limit of 10 tokens (12 spent)'],
    ['VERSION_NOT_FOUND', 'The agent has no active version of major 1'],
    ['REFUSAL', 'The model did not finish the answer'],
    ['MAX_TOKENS', 'The model did not finish the answer'],
    ['REJECTED_CREDENTIAL', 'The provider rejected the credential (status 401)'],
    ['UNUSABLE_MODEL', 'The provider cannot use the model (status 404)'],
    ['REQUEST_REJECTED', 'The provider rejected the request (status 400)'],
  ] as const)('turns %s into an invalid request, which is not retried', async (code, message) => {
    const error = await failWith(code, message);

    expect(error).toBeInstanceOf(BusinessPartnerPortalInvoiceOcrInvalidRequestError);
    expect(error.message).toBe(message);
  });

  it.each(['INVALID_ANSWER', 'PROVIDER_FAILED', 'RECORD_FAILED'] as const)(
    'lets %s through, so the job retries',
    async (code) => {
      const error = await failWith(code, 'failed');

      expect(error).toBeInstanceOf(ToolsAgentRunError);
      expect(error).not.toBeInstanceOf(BusinessPartnerPortalInvoiceOcrInvalidRequestError);
    },
  );
});
