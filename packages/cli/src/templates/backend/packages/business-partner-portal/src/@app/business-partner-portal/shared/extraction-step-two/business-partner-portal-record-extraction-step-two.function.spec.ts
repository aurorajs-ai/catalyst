import {
  BusinessPartnerPortalExtractionFieldOriginEnum as Origin,
  BusinessPartnerPortalExtractionFieldScopeEnum as Scope,
} from '@api/graphql.js';
import type { BusinessPartnerPortalDoubtReason } from './business-partner-portal-extraction-doubt.types.js';
import type { BusinessPartnerPortalExtractionStepTwoFieldRead } from './business-partner-portal-extraction-step-two-reconciliation.types.js';
import type { BusinessPartnerPortalExtractionStepTwoSnapshot } from './business-partner-portal-extraction-step-two-values.types.js';
import type { BusinessPartnerPortalExtractionStepTwoReviewAnswer } from './business-partner-portal-extraction-step-two.types.js';
import { businessPartnerPortalRecordExtractionStepTwo } from './business-partner-portal-record-extraction-step-two.function.js';

const snapshot = (): BusinessPartnerPortalExtractionStepTwoSnapshot => ({
  header: { subtotal: 300 },
  positions: [],
  doubt: {
    reasons: [{ code: 'TOTALS_MISMATCH', taxBase: 1, taxAmount: 2, total: 9 }],
    review: null,
  },
  readings: [
    { step: 'STEP_ONE', model: 'haiku', promptVersion: 'step-one-v4', replacedFields: [] },
  ],
});

const read = (
  overrides: Partial<BusinessPartnerPortalExtractionStepTwoFieldRead>,
): BusinessPartnerPortalExtractionStepTwoFieldRead => ({
  scope: Scope.HEADER,
  origin: Origin.FIXED,
  code: 'subtotal',
  positionId: null,
  positionNumber: null,
  stepOneValue: 300,
  stepTwoValue: 261,
  discardedValues: [],
  outcome: 'REPLACED',
  isDiscrepant: true,
  ...overrides,
});

const review = (
  overrides: Partial<BusinessPartnerPortalExtractionStepTwoReviewAnswer> = {},
): BusinessPartnerPortalExtractionStepTwoReviewAnswer => ({
  fields: { header: [], lines: [], taxBreakdowns: [] },
  actions: [],
  reconciled: true,
  humanReviewReason: null,
  ...overrides,
});

const READING = { model: 'sonnet-dated', promptVersion: 'step-two-v1' };

describe('businessPartnerPortalRecordExtractionStepTwo', () => {
  it('stores the review without its values: actions, reconciled and humanReviewReason', () => {
    const result = businessPartnerPortalRecordExtractionStepTwo({
      snapshot: snapshot(),
      review: review({ reconciled: true }),
      invalidOperationReasons: [],
      reading: READING,
      entries: [],
    });

    expect(result?.doubt?.review).toEqual({
      actions: [],
      reconciled: true,
      humanReviewReason: null,
    });
  });

  it('adds OPERATION_INVALID and, when it did not reconcile, NOT_RECONCILED to the reasons', () => {
    const invalid: BusinessPartnerPortalDoubtReason = {
      code: 'OPERATION_INVALID',
      field: 'subtotal',
      operands: [1],
      operator: 'add',
      result: 2,
    };

    const result = businessPartnerPortalRecordExtractionStepTwo({
      snapshot: snapshot(),
      review: review({ reconciled: false, humanReviewReason: 'Missing the advance' }),
      invalidOperationReasons: [invalid],
      reading: READING,
      entries: [],
    });

    expect(result?.doubt?.reasons.map(({ code }) => code)).toEqual([
      'TOTALS_MISMATCH',
      'OPERATION_INVALID',
      'NOT_RECONCILED',
    ]);
    expect(result?.doubt?.reasons.at(-1)).toEqual({
      code: 'NOT_RECONCILED',
      humanReviewReason: 'Missing the advance',
    });
  });

  it('appends a STEP_TWO reading with the model, the prompt and the fields it replaced', () => {
    const result = businessPartnerPortalRecordExtractionStepTwo({
      snapshot: snapshot(),
      review: null,
      invalidOperationReasons: [],
      reading: READING,
      entries: [
        read({}),
        read({ code: 'positionTotal', scope: Scope.LINE, positionId: 'p', positionNumber: 2 }),
        read({ code: 'invoiceDate', outcome: 'EQUAL' }),
        read({ code: 'dueDate', outcome: 'KEPT_HUMAN_CORRECTION' }),
      ],
    });

    expect(result?.readings).toEqual([
      expect.objectContaining({ step: 'STEP_ONE' }),
      {
        step: 'STEP_TWO',
        model: 'sonnet-dated',
        promptVersion: 'step-two-v1',
        replacedFields: ['subtotal', 'positions[2].positionTotal'],
      },
    ]);
    // No review was asked: the doubt block is untouched.
    expect(result?.doubt).toEqual(snapshot().doubt);
  });

  it('lists the replaced fields of a tax breakdown row as taxBreakdowns[N].code', () => {
    const result = businessPartnerPortalRecordExtractionStepTwo({
      snapshot: snapshot(),
      review: null,
      invalidOperationReasons: [],
      reading: READING,
      entries: [],
      breakdownEntries: [
        {
          breakdownId: 'b1',
          breakdownNumber: 1,
          code: 'base',
          stepOneValue: 200,
          stepTwoValue: 169.87,
          outcome: 'REPLACED',
          isDiscrepant: true,
        },
        {
          breakdownId: 'b2',
          breakdownNumber: 2,
          code: 'amount',
          stepOneValue: 1,
          stepTwoValue: 1,
          outcome: 'EQUAL',
          isDiscrepant: false,
        },
      ],
    });

    expect(result?.readings?.at(-1)?.replacedFields).toEqual(['taxBreakdowns[1].base']);
  });

  it('records nothing when the model was not called', () => {
    const input = snapshot();

    expect(
      businessPartnerPortalRecordExtractionStepTwo({
        snapshot: input,
        review: null,
        invalidOperationReasons: [],
        reading: null,
        entries: [],
      }),
    ).toEqual(snapshot());
  });

  it('is null without a snapshot', () => {
    expect(
      businessPartnerPortalRecordExtractionStepTwo({
        snapshot: null,
        review: review(),
        invalidOperationReasons: [],
        reading: READING,
        entries: [],
      }),
    ).toBeNull();
  });

  it('creates the blocks an older snapshot lacks, and does not mutate its input', () => {
    const old: BusinessPartnerPortalExtractionStepTwoSnapshot = { header: {}, positions: [] };
    const before = structuredClone(old);

    const result = businessPartnerPortalRecordExtractionStepTwo({
      snapshot: old,
      review: review(),
      invalidOperationReasons: [],
      reading: READING,
      entries: [],
    });

    expect(old).toEqual(before);
    expect(result?.doubt?.review?.reconciled).toBe(true);
    expect(result?.readings).toHaveLength(1);
  });
});
