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

/** A figure copied as printed: `none` with the printed figure as its single operand. */
const printed = (field: string, figure: number): BusinessPartnerPortalDoubtReviewAction =>
  action({
    field,
    kind: 'confirm',
    operation: { operands: [figure], operator: 'none', result: figure },
  });

// One action per numeric value of the default review, each of them backing its value.
const BACKING_ACTIONS = [
  action(),
  printed('totalAmount', 290),
  printed('lines[1].positionTotal', 261),
  printed('lines[2].positionTotal', 10),
  printed('taxBreakdowns[1].base', 169.87),
  printed('taxBreakdowns[1].amount', 35.67),
];

/** The actions that back every default value, with `replacing` taking the place of the ones it names. */
const backing = (
  ...replacing: BusinessPartnerPortalDoubtReviewAction[]
): BusinessPartnerPortalDoubtReviewAction[] => [
  ...BACKING_ACTIONS.filter(({ field }) => !replacing.some((other) => other.field === field)),
  ...replacing,
];

/** The backing actions of every default value except those of `fields`. */
const backingWithout = (...fields: string[]): BusinessPartnerPortalDoubtReviewAction[] =>
  BACKING_ACTIONS.filter(({ field }) => !fields.includes(field));

const review = (
  actions: BusinessPartnerPortalDoubtReviewAction[],
  header: { code: string; value: string | null }[] = [
    { code: 'subtotal', value: '261' },
    { code: 'totalAmount', value: '290' },
  ],
): BusinessPartnerPortalExtractionStepTwoReviewAnswer => ({
  fields: {
    header,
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
  reasonAnswers: [],
  lineTaxCorrections: [],
  removedTaxBreakdowns: [],
  humanReviewReason: null,
});

const headerCodes = (result: { review: BusinessPartnerPortalExtractionStepTwoReviewAnswer }) =>
  result.review.fields.header.map(({ code }) => code);

const check = businessPartnerPortalCheckExtractionStepTwoOperations;

describe('businessPartnerPortalCheckExtractionStepTwoOperations', () => {
  it('applies every numeric value an action backs: the operation holds and the value is its result', () => {
    const result = check(review(backing()));

    expect(result.reasons).toEqual([]);
    expect([...result.rejectedFields]).toEqual([]);
    expect(result.review.fields).toEqual(review([]).fields);
  });

  it('accepts a sum', () => {
    const result = check(
      review(
        backing(
          action({
            operation: { operands: [191.21, 30, 21.34], operator: 'add', result: 242.55 },
          }),
        ),
        [
          { code: 'subtotal', value: '242.55' },
          { code: 'totalAmount', value: '290' },
        ],
      ),
    );

    expect(result.reasons).toEqual([]);
    expect(headerCodes(result)).toEqual(['subtotal', 'totalAmount']);
  });

  it('tolerates half a cent in the operation and no more', () => {
    const withResult = (result: number) =>
      check(
        review(backing(action({ operation: { operands: [10, 5], operator: 'add', result } })), [
          { code: 'subtotal', value: String(result) },
          { code: 'totalAmount', value: '290' },
        ]),
      );

    expect(withResult(15.005).reasons).toEqual([]);
    expect(withResult(15.006).reasons).toHaveLength(1);
  });

  describe('a false operation', () => {
    it('does not apply the value and reports OPERATION_FALSE with the operation; the action stays', () => {
      const wrong = action({
        operation: { operands: [290, 29], operator: 'subtract', result: 300 },
      });

      const result = check(review(backing(wrong)));

      expect(result.reasons).toEqual([
        {
          code: 'OPERATION_INVALID',
          cause: 'OPERATION_FALSE',
          field: 'subtotal',
          operands: [290, 29],
          operator: 'subtract',
          result: 300,
          value: 261,
        },
      ]);
      expect(headerCodes(result)).toEqual(['totalAmount']);
      // The action itself stays: it is the history of what the model claimed.
      expect(result.review.actions).toContainEqual(wrong);
      expect(result.review.fields.lines).toHaveLength(2);
    });

    it('drops a tax breakdown row field named taxBreakdowns[N].code', () => {
      const wrong = action({
        field: 'taxBreakdowns[1].base',
        operation: { operands: [200, 30], operator: 'subtract', result: 1 },
      });

      const result = check(review(backing(wrong)));

      expect(result.reasons).toHaveLength(1);
      expect(result.review.fields.taxBreakdowns).toEqual([
        { breakdownNumber: 1, fields: [{ code: 'amount', value: '35.67' }] },
      ]);
      expect(result.review.fields.header).toHaveLength(2);
    });

    it('drops a line field named lines[N].code', () => {
      const wrong = action({
        field: 'lines[1].positionTotal',
        operation: { operands: [290, 29], operator: 'subtract', result: 1 },
      });

      const result = check(review(backing(wrong)));

      expect(result.reasons).toHaveLength(1);
      expect(result.review.fields.lines).toEqual([
        { positionNumber: 1, fields: [] },
        { positionNumber: 2, fields: [{ code: 'positionTotal', value: '10' }] },
      ]);
      expect(result.review.fields.header).toHaveLength(2);
    });

    it('reports the rejected field names', () => {
      const wrong = action({
        field: 'lines[2].positionTotal',
        operation: { operands: [1, 1], operator: 'add', result: 5 },
      });

      const result = check(review(backing(wrong)));

      expect([...result.rejectedFields]).toEqual(['lines[2].positionTotal']);
    });

    it('is also a none that does not hold: two operands, or one that is not the result', () => {
      const twoOperands = action({
        operation: { operands: [261, 1], operator: 'none', result: 261 },
      });
      const otherFigure = action({
        field: 'totalAmount',
        operation: { operands: [289], operator: 'none', result: 290 },
      });

      const result = check(review(backing(twoOperands, otherFigure)));

      expect(result.reasons.map(({ field, cause }) => [field, cause])).toEqual([
        ['subtotal', 'OPERATION_FALSE'],
        ['totalAmount', 'OPERATION_FALSE'],
      ]);
      expect(headerCodes(result)).toEqual([]);
    });

    it('is not rescued by a later action that holds: any false operation rejects the field', () => {
      const wrong = action({
        operation: { operands: [290, 29], operator: 'subtract', result: 300 },
      });

      const result = check(review([...backing(wrong), printed('subtotal', 261)]));

      expect(result.reasons.map(({ cause }) => cause)).toEqual(['OPERATION_FALSE']);
      expect(headerCodes(result)).toEqual(['totalAmount']);
    });
  });

  describe('a value that is not the result of its operation', () => {
    it('is not applied and reports VALUE_NOT_RESULT with the operation and the value written', () => {
      const result = check(
        review(backing(), [
          { code: 'subtotal', value: '262' },
          { code: 'totalAmount', value: '290' },
        ]),
      );

      expect(result.reasons).toEqual([
        {
          code: 'OPERATION_INVALID',
          cause: 'VALUE_NOT_RESULT',
          field: 'subtotal',
          operands: [290, 29],
          operator: 'subtract',
          result: 261,
          value: 262,
        },
      ]);
      expect([...result.rejectedFields]).toEqual(['subtotal']);
      expect(headerCodes(result)).toEqual(['totalAmount']);
    });

    it('tolerates half a cent between the value and the result and no more', () => {
      const withValue = (value: string) =>
        check(
          review(backing(), [
            { code: 'subtotal', value },
            { code: 'totalAmount', value: '290' },
          ]),
        );

      expect(withValue('261.005').reasons).toEqual([]);
      expect(withValue('261.006').reasons).toHaveLength(1);
    });

    it('applies to a none: the printed figure is the result, and the value is another number', () => {
      const result = check(
        review(backing(), [
          { code: 'subtotal', value: '261' },
          { code: 'totalAmount', value: '291' },
        ]),
      );

      expect(result.reasons).toEqual([
        expect.objectContaining({
          cause: 'VALUE_NOT_RESULT',
          field: 'totalAmount',
          operator: 'none',
          operands: [290],
          result: 290,
          value: 291,
        }),
      ]);
    });
  });

  describe('a numeric value no action names', () => {
    it('is not applied and reports NO_OPERATION with the value and no operation', () => {
      const result = check(review(backingWithout('totalAmount')));

      expect(result.reasons).toEqual([
        {
          code: 'OPERATION_INVALID',
          cause: 'NO_OPERATION',
          field: 'totalAmount',
          operands: [],
          operator: null,
          result: null,
          value: 290,
        },
      ]);
      expect(headerCodes(result)).toEqual(['subtotal']);
      expect([...result.rejectedFields]).toEqual(['totalAmount']);
    });

    it('is checked on lines and tax breakdown rows too', () => {
      const result = check(
        review(backingWithout('lines[2].positionTotal', 'taxBreakdowns[1].base')),
      );

      expect(result.reasons.map(({ field, cause }) => [field, cause])).toEqual([
        ['lines[2].positionTotal', 'NO_OPERATION'],
        ['taxBreakdowns[1].base', 'NO_OPERATION'],
      ]);
      expect(result.review.fields.lines[1]!.fields).toEqual([]);
      expect(result.review.fields.taxBreakdowns[0]!.fields).toEqual([
        { code: 'amount', value: '35.67' },
      ]);
    });

    it('is not backed by the action of a line that shares its code: the header field needs its own', () => {
      const result = check(
        review([...backingWithout('totalAmount'), printed('lines[1].totalAmount', 290)]),
      );

      expect(result.reasons.map(({ field }) => field)).toEqual(['totalAmount']);
    });
  });

  describe('several actions naming the same field', () => {
    const first = action({ operation: { operands: [300, 39], operator: 'subtract', result: 261 } });

    it('back the value with the LAST one: its operation holds and its result is the value', () => {
      const last = action({
        operation: { operands: [290, 29], operator: 'subtract', result: 261 },
      });

      const result = check(review([...backingWithout('subtotal'), first, last]));

      expect(result.reasons).toEqual([]);
      expect(headerCodes(result)).toEqual(['subtotal', 'totalAmount']);
    });

    it('do not back a value that equals the result of an earlier one only', () => {
      const last = action({
        operation: { operands: [300, 40], operator: 'subtract', result: 260 },
      });

      const result = check(review([...backingWithout('subtotal'), first, last]));

      expect(result.reasons).toEqual([
        expect.objectContaining({
          cause: 'VALUE_NOT_RESULT',
          field: 'subtotal',
          result: 260,
          value: 261,
        }),
      ]);
    });
  });

  describe('a field the review names more than once', () => {
    const subtotal = (...values: string[]) => values.map((value) => ({ code: 'subtotal', value }));

    it('rejects the field when an unbacked value comes before the backed one, and drops every entry', () => {
      const result = check(
        review(backing(), [...subtotal('999', '261'), { code: 'totalAmount', value: '290' }]),
      );

      expect(result.reasons).toEqual([
        expect.objectContaining({ cause: 'VALUE_NOT_RESULT', field: 'subtotal', value: 999 }),
      ]);
      expect([...result.rejectedFields]).toEqual(['subtotal']);
      expect(headerCodes(result)).toEqual(['totalAmount']);
    });

    it('rejects the field when the backed value comes first and the unbacked one second', () => {
      const result = check(
        review(backing(), [...subtotal('261', '999'), { code: 'totalAmount', value: '290' }]),
      );

      expect(result.reasons).toEqual([
        expect.objectContaining({ cause: 'VALUE_NOT_RESULT', field: 'subtotal', value: 999 }),
      ]);
      expect(headerCodes(result)).toEqual(['totalAmount']);
    });

    it('does not reject the same backed value listed twice, and reports no reason', () => {
      const result = check(review(backing(), subtotal('261', '261')));

      expect(result.reasons).toEqual([]);
      expect(headerCodes(result)).toEqual(['subtotal', 'subtotal']);
    });

    it('rejects a line listed twice with the same position and code and different values', () => {
      const input = review(backing());
      input.fields.lines = [
        { positionNumber: 1, fields: [{ code: 'positionTotal', value: '5' }] },
        { positionNumber: 1, fields: [{ code: 'positionTotal', value: '261' }] },
      ];

      const result = check(input);

      expect(result.reasons).toEqual([
        expect.objectContaining({
          cause: 'VALUE_NOT_RESULT',
          field: 'lines[1].positionTotal',
          value: 5,
        }),
      ]);
      expect(result.review.fields.lines.flatMap(({ fields }) => fields)).toEqual([]);
    });

    it('rejects a tax breakdown row listed twice with different values', () => {
      const input = review(backing());
      input.fields.taxBreakdowns = [
        { breakdownNumber: 1, fields: [{ code: 'base', value: '1' }] },
        { breakdownNumber: 1, fields: [{ code: 'base', value: '169.87' }] },
      ];

      const result = check(input);

      expect(result.reasons).toEqual([
        expect.objectContaining({
          cause: 'VALUE_NOT_RESULT',
          field: 'taxBreakdowns[1].base',
          value: 1,
        }),
      ]);
      expect(result.review.fields.taxBreakdowns.flatMap(({ fields }) => fields)).toEqual([]);
    });

    it('shows in a false-operation reason a value the review really carried for that field', () => {
      const wrong = action({
        operation: { operands: [290, 29], operator: 'subtract', result: 300 },
      });

      const result = check(review(backing(wrong), subtotal('261', '262')));

      expect(result.reasons).toEqual([
        expect.objectContaining({ cause: 'OPERATION_FALSE', field: 'subtotal', value: 261 }),
      ]);
    });
  });

  describe('values that are not numeric', () => {
    it('keep today behavior: applied with no action, or with a none that does no arithmetic', () => {
      const result = check(
        review(
          [
            ...backing(),
            action({
              field: 'supplierInvoiceNumber',
              kind: 'confirm',
              operation: { operands: [], operator: 'none', result: 0 },
            }),
          ],
          [
            { code: 'subtotal', value: '261' },
            { code: 'totalAmount', value: '290' },
            { code: 'supplierInvoiceNumber', value: 'A-1' },
            { code: 'invoiceDate', value: '2026-11-12' },
          ],
        ),
      );

      expect(result.reasons).toEqual([]);
      expect(headerCodes(result)).toEqual([
        'subtotal',
        'totalAmount',
        'supplierInvoiceNumber',
        'invoiceDate',
      ]);
    });

    it('are still rejected when their action has a false add or subtract', () => {
      const wrong = action({
        field: 'supplierInvoiceNumber',
        operation: { operands: [1, 1], operator: 'add', result: 5 },
      });

      const result = check(
        review([...backing(), wrong], [{ code: 'supplierInvoiceNumber', value: 'A-1' }]),
      );

      expect(result.reasons.map(({ cause }) => cause)).toEqual(['OPERATION_FALSE']);
      expect(headerCodes(result)).toEqual([]);
    });
  });

  it('does not report a numeric value the review leaves empty: there is nothing to apply', () => {
    const result = check(
      review(backingWithout('totalAmount'), [
        { code: 'subtotal', value: '261' },
        { code: 'totalAmount', value: null },
      ]),
    );

    expect(result.reasons).toEqual([]);
  });

  it('does not mutate its input', () => {
    const input = review([action({ operation: { operands: [1, 1], operator: 'add', result: 5 } })]);
    const before = structuredClone(input);

    check(input);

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
