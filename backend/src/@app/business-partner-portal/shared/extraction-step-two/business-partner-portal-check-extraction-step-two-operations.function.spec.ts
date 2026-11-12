import {
  businessPartnerPortalCheckExtractionStepTwoOperations,
  businessPartnerPortalDropRejectedAnswerValues,
} from './business-partner-portal-check-extraction-step-two-operations.function.js';
import type { BusinessPartnerPortalDoubtReviewAction } from './business-partner-portal-extraction-doubt.types.js';
import type { BusinessPartnerPortalExtractionStepTwoReviewAnswer } from './business-partner-portal-extraction-step-two.types.js';

const action = (
  overrides: Partial<BusinessPartnerPortalDoubtReviewAction> = {},
): BusinessPartnerPortalDoubtReviewAction => ({
  field: 'subtotal',
  kind: 'correct',
  from: '300',
  to: '261',
  evidence: ['Total 290.00', 'IVA -29.00'],
  explanation: 'The commission is deducted',
  operation: { operands: [290, 29], operator: 'subtract', result: 261 },
  ...overrides,
});

const review = (
  actions: BusinessPartnerPortalDoubtReviewAction[],
): BusinessPartnerPortalExtractionStepTwoReviewAnswer => ({
  fields: {
    header: [
      { code: 'subtotal', value: '261' },
      { code: 'totalAmount', value: '290' },
    ],
    lines: [
      { positionNumber: 1, fields: [{ code: 'positionTotal', value: '261' }] },
      { positionNumber: 2, fields: [{ code: 'positionTotal', value: '10' }] },
    ],
    taxBreakdowns: [
      {
        breakdownNumber: 1,
        fields: [
          { code: 'base', value: '169.87' },
          { code: 'amount', value: '35.67' },
        ],
      },
    ],
  },
  actions,
  reconciled: true,
  humanReviewReason: null,
});

describe('businessPartnerPortalCheckExtractionStepTwoOperations', () => {
  it('accepts a subtraction: the first operand minus the rest equals the result', () => {
    const result = businessPartnerPortalCheckExtractionStepTwoOperations(review([action()]));

    expect(result.reasons).toEqual([]);
    expect(result.review.fields.header).toHaveLength(2);
  });

  it('accepts a sum', () => {
    const result = businessPartnerPortalCheckExtractionStepTwoOperations(
      review([
        action({ operation: { operands: [191.21, 30, 21.34], operator: 'add', result: 242.55 } }),
      ]),
    );

    expect(result.reasons).toEqual([]);
  });

  it('tolerates half a cent and no more', () => {
    const near = action({ operation: { operands: [10, 5], operator: 'add', result: 15.005 } });
    const far = action({ operation: { operands: [10, 5], operator: 'add', result: 15.006 } });

    expect(businessPartnerPortalCheckExtractionStepTwoOperations(review([near])).reasons).toEqual(
      [],
    );
    expect(
      businessPartnerPortalCheckExtractionStepTwoOperations(review([far])).reasons,
    ).toHaveLength(1);
  });

  it('rejects a false operation: the value is not applied and OPERATION_INVALID is reported', () => {
    const wrong = action({ operation: { operands: [290, 29], operator: 'subtract', result: 300 } });

    const result = businessPartnerPortalCheckExtractionStepTwoOperations(review([wrong]));

    expect(result.reasons).toEqual([
      {
        code: 'OPERATION_INVALID',
        field: 'subtotal',
        operands: [290, 29],
        operator: 'subtract',
        result: 300,
      },
    ]);
    expect(result.review.fields.header.map(({ code }) => code)).toEqual(['totalAmount']);
    // The action itself stays: it is the history of what the model claimed.
    expect(result.review.actions).toEqual([wrong]);
    expect(result.review.fields.lines).toHaveLength(2);
  });

  it('drops the value of a tax breakdown row field named taxBreakdowns[N].code when its operation is false', () => {
    const wrong = action({
      field: 'taxBreakdowns[1].base',
      operation: { operands: [200, 30], operator: 'subtract', result: 1 },
    });

    const result = businessPartnerPortalCheckExtractionStepTwoOperations(review([wrong]));

    expect(result.reasons).toHaveLength(1);
    expect(result.review.fields.taxBreakdowns).toEqual([
      { breakdownNumber: 1, fields: [{ code: 'amount', value: '35.67' }] },
    ]);
    expect(result.review.fields.header).toHaveLength(2);
  });

  it('drops the value of a line field named lines[N].code when its operation is false', () => {
    const wrong = action({
      field: 'lines[1].positionTotal',
      operation: { operands: [290, 29], operator: 'subtract', result: 1 },
    });

    const result = businessPartnerPortalCheckExtractionStepTwoOperations(review([wrong]));

    expect(result.reasons).toHaveLength(1);
    expect(result.review.fields.lines).toEqual([
      { positionNumber: 1, fields: [] },
      { positionNumber: 2, fields: [{ code: 'positionTotal', value: '10' }] },
    ]);
    expect(result.review.fields.header).toHaveLength(2);
  });

  it('keeps a line value whose operation is true', () => {
    const result = businessPartnerPortalCheckExtractionStepTwoOperations(
      review([action({ field: 'lines[1].positionTotal' })]),
    );

    expect(result.review.fields.lines[0]!.fields).toHaveLength(1);
  });

  it('reports the rejected field names', () => {
    const wrong = action({
      field: 'lines[2].positionTotal',
      operation: { operands: [1, 1], operator: 'add', result: 5 },
    });

    const result = businessPartnerPortalCheckExtractionStepTwoOperations(review([wrong]));

    expect([...result.rejectedFields]).toEqual(['lines[2].positionTotal']);
  });

  it('does not check an action whose operator is none', () => {
    const none = action({ operation: { operands: [], operator: 'none', result: 0 } });

    const result = businessPartnerPortalCheckExtractionStepTwoOperations(review([none]));

    expect(result.reasons).toEqual([]);
    expect(result.review.fields.header).toHaveLength(2);
  });

  it('does not mutate its input', () => {
    const input = review([action({ operation: { operands: [1, 1], operator: 'add', result: 5 } })]);
    const before = structuredClone(input);

    businessPartnerPortalCheckExtractionStepTwoOperations(input);

    expect(input).toEqual(before);
  });
});

describe('businessPartnerPortalDropRejectedAnswerValues', () => {
  const answer = {
    header: [
      { code: 'subtotal', value: '1' },
      { code: 'supplierInvoiceNumber', value: 'A-1' },
    ],
    lines: [
      { positionNumber: 1, fields: [{ code: 'positionTotal', value: '7' }] },
      { positionNumber: 2, fields: [{ code: 'positionTotal', value: '8' }] },
    ],
  };

  it('drops the profile answer of the header and line fields whose action was rejected', () => {
    const result = businessPartnerPortalDropRejectedAnswerValues(
      answer,
      new Set(['subtotal', 'lines[2].positionTotal']),
    );

    expect(result.header).toEqual([{ code: 'supplierInvoiceNumber', value: 'A-1' }]);
    expect(result.lines).toEqual([
      { positionNumber: 1, fields: [{ code: 'positionTotal', value: '7' }] },
      { positionNumber: 2, fields: [] },
    ]);
  });

  it('returns the same answer when nothing was rejected', () => {
    expect(businessPartnerPortalDropRejectedAnswerValues(answer, new Set())).toEqual(answer);
  });
});
