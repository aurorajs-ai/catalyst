import {
  BusinessPartnerPortalExtractionFieldOriginEnum as Origin,
  BusinessPartnerPortalExtractionFieldScopeEnum as Scope,
} from '@api/graphql.js';
import type { BusinessPartnerPortalDoubtReason } from './business-partner-portal-extraction-doubt.types.js';
import type { BusinessPartnerPortalExtractionStepTwoFieldRead } from './business-partner-portal-extraction-step-two-reconciliation.types.js';
import type {
  BusinessPartnerPortalExtractionStepTwoAskedField,
  BusinessPartnerPortalExtractionStepTwoSnapshot,
} from './business-partner-portal-extraction-step-two-values.types.js';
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
  reasonAnswers: [],
  lineTaxCorrections: [],
  removedTaxBreakdowns: [],
  ...overrides,
});

const READING = { agent: 'invoice-fields', version: '1.0', runId: 'run-2', model: 'sonnet-dated' };

describe('businessPartnerPortalRecordExtractionStepTwo', () => {
  it('stores the review without its values: actions, reconciled and humanReviewReason', () => {
    const result = businessPartnerPortalRecordExtractionStepTwo({
      snapshot: snapshot(),
      review: review({ reconciled: true }),
      invalidOperationReasons: [],
      askedFields: [],
      reading: READING,
      entries: [],
    });

    expect(result?.doubt?.review).toEqual({
      actions: [],
      reconciled: true,
      humanReviewReason: null,
      reasonAnswers: [],
      lineTaxCorrections: [],
      removedTaxBreakdowns: [],
    });
  });

  describe('the answers to the reasons and the line tax corrections (BR-BPP-PURCHASE-INVOICE-HEADER-080)', () => {
    const mismatch: BusinessPartnerPortalDoubtReason = {
      code: 'TOTALS_MISMATCH',
      taxBase: 1,
      taxAmount: 2,
      total: 9,
    };
    const needsReview: BusinessPartnerPortalDoubtReason = {
      code: 'MODEL_NEEDS_REVIEW',
      reviewReason: 'The lines do not add up',
    };
    const answer = (reasonIndex: number, answered: boolean) => ({
      reasonIndex,
      answered,
      explanation: answered ? 'Settled' : 'The document does not say',
    });
    const record = (
      overrides: Partial<Parameters<typeof businessPartnerPortalRecordExtractionStepTwo>[0]>,
    ) =>
      businessPartnerPortalRecordExtractionStepTwo({
        snapshot: snapshot(),
        review: review(),
        invalidOperationReasons: [],
        askedFields: [],
        reading: READING,
        entries: [],
        ...overrides,
      });

    it('stores them in the review', () => {
      const lineTaxCorrections = [{ positionNumber: 1, to: null, evidence: 'x' }];
      const reasonAnswers = [answer(0, true)];

      const result = record({ review: review({ reasonAnswers, lineTaxCorrections }) });

      expect(result?.doubt?.review).toMatchObject({ reasonAnswers, lineTaxCorrections });
    });

    it('adds a visible REASON_UNANSWERED for a reason answered false, with its explanation', () => {
      const result = record({
        review: review({ reasonAnswers: [answer(0, true), answer(1, false)] }),
        askedReasons: [mismatch, needsReview],
      });

      expect(result?.doubt?.reasons).toEqual([
        mismatch,
        {
          code: 'REASON_UNANSWERED',
          reasonIndex: 1,
          askedReason: 'MODEL_NEEDS_REVIEW',
          explanation: 'The document does not say',
        },
      ]);
    });

    it('treats a reason the model did not answer at all as unanswered, without explanation', () => {
      const result = record({
        review: review({ reasonAnswers: [answer(0, true)] }),
        askedReasons: [mismatch, needsReview],
      });

      expect(result?.doubt?.reasons).toContainEqual({
        code: 'REASON_UNANSWERED',
        reasonIndex: 1,
        askedReason: 'MODEL_NEEDS_REVIEW',
        explanation: null,
      });
    });

    it('adds no unanswered reason when every reason was answered', () => {
      const result = record({
        review: review({ reasonAnswers: [answer(0, true), answer(1, true)] }),
        askedReasons: [mismatch, needsReview],
      });

      expect(result?.doubt?.reasons).toEqual([mismatch]);
    });

    it('adds LINE_TAX_CORRECTION_REJECTED with the cause when the set was not applied', () => {
      const result = record({
        lineTax: { isApplied: false, cause: 'TAX_NOT_IN_CATALOG', detail: '13.52 % is not in it' },
      });

      expect(result?.doubt?.reasons).toContainEqual({
        code: 'LINE_TAX_CORRECTION_REJECTED',
        cause: 'TAX_NOT_IN_CATALOG',
        detail: '13.52 % is not in it',
      });
    });

    describe('an applied set', () => {
      const withPositions = (): BusinessPartnerPortalExtractionStepTwoSnapshot => ({
        ...snapshot(),
        positions: [
          {
            position: { positionNumber: 1, unitPrice: 87, subtotal: 87, positionTotal: 87 },
            taxes: [{ percentage: 10 }],
          },
          {
            position: { positionNumber: 2, unitPrice: 30, subtotal: 30, positionTotal: 30 },
            taxes: [{ percentage: 10 }],
          },
          {
            position: { positionNumber: 3, unitPrice: 5, subtotal: 5, positionTotal: 5 },
            taxes: [{ percentage: 10 }],
          },
        ],
      });
      const lineTax = {
        isApplied: true as const,
        positions: [
          { positionNumber: 1, tax: { from: 10, to: null }, columns: null, taxAmount: null },
          {
            positionNumber: 2,
            tax: { from: 10, to: 22 },
            columns: {
              unitPrice: 27.27,
              subtotal: 27.27,
              discountAmount: 0,
              discountPercent: 0,
              positionTotal: 27.27,
            },
            taxAmount: 6,
          },
        ],
      };

      it('writes the new tax and amounts of the changed positions in the snapshot, and only those', () => {
        const result = record({ snapshot: withPositions(), lineTax });

        expect(result?.positions).toEqual([
          {
            position: { positionNumber: 1, unitPrice: 87, subtotal: 87, positionTotal: 87 },
            taxes: [],
          },
          {
            position: {
              positionNumber: 2,
              unitPrice: 27.27,
              subtotal: 27.27,
              discountAmount: 0,
              discountPercent: 0,
              positionTotal: 27.27,
            },
            taxes: [{ percentage: 22, amount: 6 }],
          },
          withPositions().positions[2],
        ]);
      });

      // BR-BPP-SUPPLIER-DOCUMENT-042: the snapshot carries the same tax amount the tax row is left with.
      it('updates the amount of the snapshot tax when only the line amount changed, keeping its percentage', () => {
        const result = record({
          snapshot: withPositions(),
          lineTax: {
            isApplied: true,
            positions: [
              {
                positionNumber: 3,
                tax: null,
                columns: {
                  unitPrice: 4.5,
                  subtotal: 4.5,
                  discountAmount: 0,
                  discountPercent: 0,
                  positionTotal: 4.5,
                },
                taxAmount: 0.45,
              },
            ],
          },
        });

        expect(result?.positions?.[2]?.taxes).toEqual([{ percentage: 10, amount: 0.45 }]);
      });

      it('updates the amount of the snapshot tax of a position whose total the field read replaced, with no line tax change', () => {
        const result = record({
          snapshot: withPositions(),
          taxAmountChanges: [{ positionNumber: 3, taxAmount: 0.45 }],
        });

        expect(result?.positions?.[2]?.taxes).toEqual([{ percentage: 10, amount: 0.45 }]);
      });

      it('records what it replaced as positions[N].taxes and positions[N].positionTotal', () => {
        const result = record({
          snapshot: withPositions(),
          lineTax,
          entries: [
            read({ code: 'positionTotal', scope: Scope.LINE, positionId: 'p', positionNumber: 2 }),
          ],
        });

        expect(result?.readings?.[1]?.replacedFields).toEqual([
          'positions[2].positionTotal',
          'positions[1].taxes',
          'positions[2].taxes',
        ]);
      });

      it('does not touch the snapshot positions when the set is empty', () => {
        const result = record({
          snapshot: withPositions(),
          lineTax: { isApplied: true, positions: [] },
        });

        expect(result?.positions).toEqual(withPositions().positions);
      });
    });
  });

  describe('the tax breakdown removals (BR-BPP-PURCHASE-INVOICE-HEADER-086)', () => {
    const ROWS = [
      { percentage: 10, base: 3508.36, amount: 350.84 },
      { percentage: 21, base: 2345.45, amount: 492.55 },
      { percentage: null, base: -626.8, amount: null },
    ];
    const withRows = () => ({ ...snapshot(), taxBreakdowns: structuredClone(ROWS) });
    const removed = [{ breakdownNumber: 3, evidence: 'Non Hotel Sup -626.80 -626.80' }];
    const recordRemoval = (
      taxBreakdownRemoval: Parameters<
        typeof businessPartnerPortalRecordExtractionStepTwo
      >[0]['taxBreakdownRemoval'],
    ) =>
      businessPartnerPortalRecordExtractionStepTwo({
        snapshot: withRows(),
        review: review({ removedTaxBreakdowns: removed }),
        invalidOperationReasons: [],
        taxBreakdownRemoval,
        askedFields: [],
        reading: READING,
        entries: [],
      });

    it('takes an accepted row out of the snapshot and keeps the other rows in order', () => {
      const result = recordRemoval({ isApplied: true, breakdownNumbers: [3] });

      expect(result?.taxBreakdowns).toEqual(ROWS.slice(0, 2));
      expect(result?.doubt?.review?.removedTaxBreakdowns).toEqual(removed);
      expect(result?.doubt?.reasons).toEqual(snapshot().doubt?.reasons);
    });

    it('removes by number even when the row is not the last one', () => {
      const result = recordRemoval({ isApplied: true, breakdownNumbers: [1] });

      expect(result?.taxBreakdowns).toEqual(ROWS.slice(1));
    });

    it('leaves the snapshot rows and adds TAX_BREAKDOWN_REMOVAL_REJECTED when the set was rejected', () => {
      const result = recordRemoval({
        isApplied: false,
        cause: 'TOTALS_MISMATCH',
        detail: 'bases do not match',
      });

      expect(result?.taxBreakdowns).toEqual(ROWS);
      expect(result?.doubt?.reasons).toContainEqual({
        code: 'TAX_BREAKDOWN_REMOVAL_REJECTED',
        cause: 'TOTALS_MISMATCH',
        detail: 'bases do not match',
      });
    });

    it('touches nothing when no verdict is given', () => {
      expect(recordRemoval(null)?.taxBreakdowns).toEqual(ROWS);
    });
  });

  it('adds OPERATION_INVALID and, when it did not reconcile, NOT_RECONCILED to the reasons', () => {
    const invalid: BusinessPartnerPortalDoubtReason = {
      code: 'OPERATION_INVALID',
      cause: 'OPERATION_FALSE',
      field: 'subtotal',
      operands: [1],
      operator: 'add',
      result: 2,
      value: 3,
    };

    const result = businessPartnerPortalRecordExtractionStepTwo({
      snapshot: snapshot(),
      review: review({ reconciled: false, humanReviewReason: 'Missing the advance' }),
      invalidOperationReasons: [invalid],
      askedFields: [],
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
      askedFields: [],
      reading: READING,
      entries: [
        read({}),
        read({ code: 'positionTotal', scope: Scope.LINE, positionId: 'p', positionNumber: 2 }),
        read({ code: 'invoiceDate', outcome: 'EQUAL' }),
        read({ code: 'dueDate', outcome: 'KEPT_HUMAN_CORRECTION' }),
      ],
    });

    expect(result?.readings).toStrictEqual([
      // An entry stored before the agent manager stays as it was.
      snapshot().readings![0],
      {
        step: 'STEP_TWO',
        agent: 'invoice-fields',
        version: '1.0',
        runId: 'run-2',
        model: 'sonnet-dated',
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
      askedFields: [],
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
        askedFields: [],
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
        askedFields: [],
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
      askedFields: [],
      reading: READING,
      entries: [],
    });

    expect(old).toEqual(before);
    expect(result?.doubt?.review?.reconciled).toBe(true);
    expect(result?.readings).toHaveLength(1);
  });
  describe('the requests it records for the next run', () => {
    const asked = (
      overrides: Partial<BusinessPartnerPortalExtractionStepTwoAskedField> = {},
    ): BusinessPartnerPortalExtractionStepTwoAskedField => ({
      scope: Scope.HEADER,
      origin: Origin.CUSTOM,
      code: 'agencyCode',
      dictionaryContext: 'Agency code',
      profileContext: null,
      admittedValues: [],
      ...overrides,
    });
    const record = (
      input: Partial<Parameters<typeof businessPartnerPortalRecordExtractionStepTwo>[0]>,
    ) =>
      businessPartnerPortalRecordExtractionStepTwo({
        snapshot: snapshot(),
        review: null,
        invalidOperationReasons: [],
        askedFields: [],
        reading: READING,
        entries: [],
        ...input,
      });

    it('stores the fields the run asked under stepTwo.requested', () => {
      const result = record({ askedFields: [asked(), asked({ code: 'costCenter' })] });

      expect(result?.stepTwo).toEqual({ requested: [asked(), asked({ code: 'costCenter' })] });
    });

    it('keeps what earlier runs asked and adds the new requests without repeating one', () => {
      const earlier = { ...snapshot(), stepTwo: { requested: [asked()] } };

      const result = record({
        snapshot: earlier,
        askedFields: [asked(), asked({ profileContext: 'Top right' })],
      });

      expect(result?.stepTwo?.requested).toEqual([asked(), asked({ profileContext: 'Top right' })]);
    });

    it('records nothing when the model was not called, so a failed run asks the same again', () => {
      const result = record({ reading: null, askedFields: [asked()] });

      expect(result?.stepTwo).toBeUndefined();
    });

    it('records only what the run asked, never the profile it did not ask', () => {
      const result = record({ askedFields: [] });

      expect(result?.stepTwo).toBeUndefined();
    });
  });
});
