import { BusinessPartnerKeysEnum } from '@api/business-partner-portal/shared/types/index.js';
import { BusinessPartnerPortalExtractionFieldScopeEnum } from '@api/graphql.js';
import {
  BUSINESS_PARTNER_PORTAL_INVOICE_FIELDS_AGENT,
  BUSINESS_PARTNER_PORTAL_INVOICE_REVIEW_AGENT,
} from '@app/business-partner-portal/agents/index.js';
import {
  BusinessPartnerPortalExtractionStepTwoService,
  BusinessPartnerPortalExtractionStepTwoUnrecoverableError,
  type BusinessPartnerPortalExtractionStepTwoRequest,
  type BusinessPartnerPortalExtractionStepTwoRequestedField,
} from '@app/business-partner-portal/shared/index.js';
import { ToolsAgentRunError, type ToolsAgentRunErrorCode } from '@bridges/tools/agent/index.js';
import { UnrecoverableError } from 'bullmq';

import { BusinessPartnerPortalAgentExtractionStepTwoService } from './business-partner-portal-agent-extraction-step-two.service.js';

const BATCH_MODE_KEY =
  BusinessPartnerKeysEnum.BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_BATCH_MODE;

const field = (
  code: string,
  valueType: BusinessPartnerPortalExtractionStepTwoRequestedField['valueType'] = 'TEXT',
): BusinessPartnerPortalExtractionStepTwoRequestedField => ({
  scope: BusinessPartnerPortalExtractionFieldScopeEnum.HEADER,
  code,
  dictionaryContext: null,
  profileContext: null,
  admittedValues: [],
  choices: null,
  valueType,
});

const doubtReview = {
  reasons: [],
  stepOneReading: { header: {} },
  printedTaxSummary: [],
  catalogTaxPercentages: null,
} as never;

const request = (
  overrides: Partial<BusinessPartnerPortalExtractionStepTwoRequest> = {},
): BusinessPartnerPortalExtractionStepTwoRequest => ({
  document: {
    content: Buffer.from('fictitious document bytes'),
    mediaType: 'application/pdf',
    reference: 'document-1',
  },
  requestedFields: [field('agencyCode'), field('locator')],
  positions: [],
  doubtReview: null,
  legalEntityTin: null,
  ...overrides,
});

const output = { header: [{ code: 'agencyCode', value: 'MAD01' }], lines: [] };
const completed = {
  output,
  model: 'model-that-answered',
  version: { id: 'version-id', number: '1.3' },
  runId: 'run-2',
  usage: { inputTokens: 1, outputTokens: 2 },
};

describe('BusinessPartnerPortalAgentExtractionStepTwoService', () => {
  const runner = { run: vi.fn(), submit: vi.fn(), collect: vi.fn() };
  let batchMode: unknown;
  const keyValueConfig = { getKeyValue: vi.fn(), setKeyValue: vi.fn() };
  const service = () =>
    new BusinessPartnerPortalAgentExtractionStepTwoService(runner as never, keyValueConfig);

  const rejection = (promise: Promise<unknown>): Promise<Error> =>
    promise.then(
      () => {
        throw new Error('Expected the call to reject');
      },
      (error: Error) => error,
    );

  beforeEach(() => {
    batchMode = false;
    for (const mock of Object.values(runner)) mock.mockReset();
    keyValueConfig.getKeyValue.mockReset();
    keyValueConfig.getKeyValue.mockImplementation(async () => batchMode);
    runner.run.mockResolvedValue(completed);
    runner.submit.mockResolvedValue({ reference: 'msgbatch_1', runId: 'run-3' });
    runner.collect.mockResolvedValue({ status: 'COMPLETED', ...completed });
  });

  it('is the step 2 port', () => {
    expect(service()).toBeInstanceOf(BusinessPartnerPortalExtractionStepTwoService);
  });

  it('runs invoice-fields, once, when no doubt review is asked', async () => {
    await service().submit(request());

    expect(runner.run).toHaveBeenCalledExactlyOnceWith(
      BUSINESS_PARTNER_PORTAL_INVOICE_FIELDS_AGENT,
      expect.not.objectContaining({ doubtReview: expect.anything() }),
    );
  });

  it('runs invoice-review, once, when a doubt review is asked', async () => {
    runner.run.mockResolvedValue({
      ...completed,
      output: {
        ...output,
        review: {
          fields: { header: [], lines: [], taxBreakdowns: [] },
          actions: [],
          reconciled: true,
          humanReviewReason: '',
          reasonAnswers: [],
          lineTaxCorrections: [],
          removedTaxBreakdowns: [],
        },
      },
    });

    const result = await service().submit(request({ doubtReview }));

    expect(runner.run).toHaveBeenCalledExactlyOnceWith(
      BUSINESS_PARTNER_PORTAL_INVOICE_REVIEW_AGENT,
      expect.objectContaining({ doubtReview: expect.anything() }),
    );
    expect(result).toMatchObject({
      answer: { review: { reconciled: true, humanReviewReason: null } },
      reading: { agent: 'invoice-review' },
    });
  });

  it('answers the mapped reading with the agent, its version, the run and the model', async () => {
    await expect(service().submit(request())).resolves.toStrictEqual({
      status: 'completed',
      answer: output,
      reading: {
        agent: 'invoice-fields',
        version: '1.3',
        runId: 'run-2',
        model: 'model-that-answered',
      },
    });
  });

  it('never asks the agent for an ENCRYPTED field', async () => {
    await service().submit(
      request({ requestedFields: [field('accessPin', 'ENCRYPTED'), field('agencyCode')] }),
    );

    const [, input] = runner.run.mock.calls[0]!;
    expect(input.requestedFields.map(({ code }: { code: string }) => code)).toEqual(['agencyCode']);
  });

  it('calls no agent when only ENCRYPTED fields are asked and there is no doubt', async () => {
    await expect(
      service().submit(request({ requestedFields: [field('accessPin', 'ENCRYPTED')] })),
    ).resolves.toStrictEqual({ status: 'completed', answer: { header: [], lines: [] } });
    expect(runner.run).not.toHaveBeenCalled();
    expect(runner.submit).not.toHaveBeenCalled();
  });

  it('defers the call in batch mode, read on every attempt, and keeps which agent it was', async () => {
    batchMode = true;

    await expect(service().submit(request())).resolves.toStrictEqual({
      status: 'pending',
      ref: 'invoice-fields:msgbatch_1',
    });

    expect(keyValueConfig.getKeyValue).toHaveBeenCalledWith(BATCH_MODE_KEY);
    expect(runner.submit).toHaveBeenCalledExactlyOnceWith(
      BUSINESS_PARTNER_PORTAL_INVOICE_FIELDS_AGENT,
      expect.anything(),
    );
    expect(runner.run).not.toHaveBeenCalled();
  });

  it.each([
    ['invoice-fields', BUSINESS_PARTNER_PORTAL_INVOICE_FIELDS_AGENT],
    ['invoice-review', BUSINESS_PARTNER_PORTAL_INVOICE_REVIEW_AGENT],
  ])('collects a reference of %s with its definition', async (agent, definition) => {
    const result = await service().collect(`${agent}:msgbatch_1`);

    expect(runner.collect).toHaveBeenCalledExactlyOnceWith(definition, 'msgbatch_1');
    expect(result).toMatchObject({ status: 'completed', reading: { agent, runId: 'run-2' } });
  });

  it('keeps the same reference while the call is pending', async () => {
    runner.collect.mockResolvedValue({ status: 'PENDING' });

    await expect(service().collect('invoice-review:msgbatch_1')).resolves.toStrictEqual({
      status: 'pending',
      ref: 'invoice-review:msgbatch_1',
    });
  });

  it('fails a reference from before the agent manager as a retryable attempt', async () => {
    runner.collect.mockRejectedValue(new ToolsAgentRunError('UNKNOWN_REFERENCE', 'no run'));

    const error = await rejection(service().collect('msgbatch_before'));

    expect(runner.collect).toHaveBeenCalledWith(expect.anything(), 'msgbatch_before');
    expect(error).not.toBeInstanceOf(UnrecoverableError);
  });

  it('fails a collected run without retries on a final failure', async () => {
    runner.collect.mockRejectedValue(new ToolsAgentRunError('REFUSAL', 'refused'));

    const error = await rejection(service().collect('invoice-fields:msgbatch_1'));

    expect(error).toBeInstanceOf(BusinessPartnerPortalExtractionStepTwoUnrecoverableError);
    expect(error.message).toBe('refused');
  });

  it('lets a failed read of the batch mode through, so the job retries', async () => {
    const failure = new Error('key-value store down');
    keyValueConfig.getKeyValue.mockRejectedValue(failure);

    await expect(service().submit(request())).rejects.toBe(failure);
    expect(runner.run).not.toHaveBeenCalled();
    expect(runner.submit).not.toHaveBeenCalled();
  });

  it.each([null, 'true'])('fails without retries when the batch mode is %j', async (value) => {
    batchMode = value;

    const error = await rejection(service().submit(request()));

    expect(error).toBeInstanceOf(BusinessPartnerPortalExtractionStepTwoUnrecoverableError);
    expect(error.message).toContain(BATCH_MODE_KEY);
    expect(runner.run).not.toHaveBeenCalled();
  });

  const failures: [ToolsAgentRunErrorCode, string][] = [
    ['MISSING_CONFIGURATION', 'The environment variable ANTHROPIC_API_KEY has no value'],
    ['MONTHLY_LIMIT_REACHED', 'The agent reached its monthly limit of 10 tokens (12 spent)'],
    ['VERSION_NOT_FOUND', 'The agent has no active version of major 1'],
    ['REFUSAL', 'The model did not finish the answer'],
    ['MAX_TOKENS', 'The model did not finish the answer'],
    ['REJECTED_CREDENTIAL', 'The provider rejected the credential (status 401)'],
    ['UNUSABLE_MODEL', 'The provider cannot use the model (status 404)'],
    ['REQUEST_REJECTED', 'The provider rejected the request (status 400)'],
  ];

  it.each(failures)('fails without retries on %s, naming the cause', async (code, message) => {
    runner.run.mockRejectedValue(new ToolsAgentRunError(code, message));

    const error = await rejection(service().submit(request()));

    expect(error).toBeInstanceOf(BusinessPartnerPortalExtractionStepTwoUnrecoverableError);
    expect(error.message).toBe(message);
  });

  it.each(['INVALID_ANSWER', 'PROVIDER_FAILED'] as const)(
    'lets %s through, so the job retries',
    async (code) => {
      runner.run.mockRejectedValue(new ToolsAgentRunError(code, 'failed'));

      const error = await rejection(service().submit(request()));

      expect(error).toBeInstanceOf(ToolsAgentRunError);
      expect(error).not.toBeInstanceOf(UnrecoverableError);
    },
  );
});
