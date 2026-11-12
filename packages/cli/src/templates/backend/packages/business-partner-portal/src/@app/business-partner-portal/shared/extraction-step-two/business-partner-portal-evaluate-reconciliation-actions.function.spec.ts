import { businessPartnerPortalEvaluateReconciliationActions } from './business-partner-portal-evaluate-reconciliation-actions.function.js';
import type { BusinessPartnerPortalExtractionStepTwoReconciliationAction as Action } from './business-partner-portal-extraction-step-two.types.js';

const action = (overrides: Partial<Action> = {}): Action => ({
  field: 'totalAmount',
  kind: 'correct',
  from: 1535.54,
  to: 235.54,
  operation: { operands: [1535.54, 1300], operator: 'subtract', result: 235.54 },
  evidence: ['Total 1535.54', 'Advance D24/26 1300.00'],
  explanation: '1300.00 is an advance already invoiced',
  ...overrides,
});

// What step 1 read and what the invoice holds. Decimal columns come back as text.
const STEP_ONE = {
  supplierInvoiceNumber: 'F-1',
  invoiceDate: '2026-10-01',
  supplierTin: 'ESB12345678',
  currencyCode: 'EUR',
  subtotal: 221.21,
  taxAmount: 40.15,
  totalAmount: 1535.54,
};
const CURRENT = {
  supplierInvoiceNumber: 'F-1',
  invoiceDate: '2026-10-01',
  supplierTin: 'ESB12345678',
  currencyCode: 'EUR',
  subtotal: '221.21',
  taxAmount: '40.15',
  totalAmount: '1535.54',
};

const evaluate = (
  actions: Action[],
  current: Record<string, unknown> = CURRENT,
  stepOne: Record<string, unknown> = STEP_ONE,
) => businessPartnerPortalEvaluateReconciliationActions(actions, stepOne, current);

const outcomes = (actions: Action[], current?: Record<string, unknown>): string[] =>
  evaluate(actions, current).actions.map((item) => item.outcome);

describe('businessPartnerPortalEvaluateReconciliationActions', () => {
  describe('CONFIRMED', () => {
    it('confirms without writing anything', () => {
      const result = evaluate([
        action({
          kind: 'confirm',
          from: 'F-1',
          to: 'F-1',
          field: 'supplierInvoiceNumber',
          operation: null,
        }),
      ]);

      expect(result.actions[0]!.outcome).toBe('CONFIRMED');
      expect(result.changes).toEqual({});
    });
  });

  describe('operations (tolerance of one cent)', () => {
    it('applies a subtraction that holds', () => {
      const result = evaluate([action()]);

      expect(result.actions[0]!.outcome).toBe('APPLIED');
      expect(result.changes).toEqual({ totalAmount: 235.54 });
    });

    it('applies an addition that holds', () => {
      const result = evaluate([
        action({
          field: 'subtotal',
          from: 221.21,
          to: 199.87,
          operation: { operands: [169.87, 30], operator: 'add', result: 199.87 },
        }),
      ]);

      expect(result.actions[0]!.outcome).toBe('APPLIED');
      expect(result.changes).toEqual({ subtotal: 199.87 });
    });

    it('applies the operator none when its one operand is the result', () => {
      const result = evaluate([
        action({
          field: 'taxAmount',
          to: 35.67,
          operation: { operands: [35.67], operator: 'none', result: 35.67 },
        }),
      ]);

      expect(result.actions[0]!.outcome).toBe('APPLIED');
      expect(result.changes).toEqual({ taxAmount: 35.67 });
    });

    it('subtracts every operand after the first', () => {
      const result = evaluate([
        action({
          operation: { operands: [1535.54, 1000, 300], operator: 'subtract', result: 235.54 },
        }),
      ]);

      expect(result.actions[0]!.outcome).toBe('APPLIED');
    });

    it('accepts a result one cent off the arithmetic', () => {
      // 1535.54 - 1300 = 235.54: the declared 235.55 is one cent away.
      const result = evaluate([
        action({
          to: 235.55,
          operation: { operands: [1535.54, 1300], operator: 'subtract', result: 235.55 },
        }),
      ]);

      expect(result.actions[0]!.outcome).toBe('APPLIED');
    });

    it('rejects a result two cents off the arithmetic', () => {
      const result = evaluate([
        action({
          to: 235.56,
          operation: { operands: [1535.54, 1300], operator: 'subtract', result: 235.56 },
        }),
      ]);

      expect(result.actions[0]!.outcome).toBe('INVALID_ARITHMETIC');
      expect(result.changes).toEqual({});
    });

    it('rejects a result that is a whole unit off', () => {
      const result = evaluate([
        action({
          to: 236.54,
          operation: { operands: [1535.54, 1300], operator: 'subtract', result: 236.54 },
        }),
      ]);

      expect(result.actions[0]!.outcome).toBe('INVALID_ARITHMETIC');
    });

    it('rejects the operator none with more than one operand, or with an operand that is not the result', () => {
      expect(
        outcomes([action({ operation: { operands: [1, 2], operator: 'none', result: 1 } })]),
      ).toEqual(['INVALID_ARITHMETIC']);
      expect(
        outcomes([action({ operation: { operands: [236], operator: 'none', result: 235.54 } })]),
      ).toEqual(['INVALID_ARITHMETIC']);
    });

    it('rejects an operation with no operand', () => {
      expect(
        outcomes([action({ operation: { operands: [], operator: 'add', result: 0 }, to: 0 })]),
      ).toEqual(['INVALID_ARITHMETIC']);
    });
  });

  describe('amount fields need an operation that explains them', () => {
    it.each(['subtotal', 'taxAmount', 'totalAmount'])(
      'rejects a %s action without operation',
      (field) => {
        const result = evaluate([action({ field, operation: null })]);

        expect(result.actions[0]!.outcome).toBe('INVALID_ARITHMETIC');
        expect(result.changes).toEqual({});
      },
    );

    it('rejects an amount whose `to` differs from the result of its operation by more than a cent', () => {
      const result = evaluate([
        action({
          to: 300,
          operation: { operands: [1535.54, 1300], operator: 'subtract', result: 235.54 },
        }),
      ]);

      expect(result.actions[0]!.outcome).toBe('INVALID_ARITHMETIC');
    });

    it('applies a text field without operation', () => {
      const result = evaluate([
        action({ field: 'supplierInvoiceNumber', from: 'F-1', to: 'F-2', operation: null }),
      ]);

      expect(result.actions[0]!.outcome).toBe('APPLIED');
      expect(result.changes).toEqual({ supplierInvoiceNumber: 'F-2' });
    });
  });

  describe('NOT_APPLICABLE', () => {
    it.each(['dueDate', 'supplierLegalName', 'description', 'discountAmount'])(
      'does not apply an action on %s: it is not one of the seven reconciled fields',
      (field) => {
        const result = evaluate([action({ field, operation: null, to: 'x' })]);

        expect(result.actions[0]!.outcome).toBe('NOT_APPLICABLE');
        expect(result.changes).toEqual({});
      },
    );
  });

  describe('UNREADABLE', () => {
    it.each([
      ['a currency that is not three letters', 'currencyCode', 'EURO'],
      ['a currency with digits', 'currencyCode', 'E1R'],
      ['a text longer than its column', 'supplierInvoiceNumber', 'X'.repeat(65)],
      ['a tin longer than its column', 'supplierTin', 'X'.repeat(65)],
      ['a date that is not an ISO calendar day', 'invoiceDate', '01/10/2026'],
      ['a date that does not exist', 'invoiceDate', '2026-02-30'],
      ['a null value', 'supplierInvoiceNumber', null],
    ])('does not write %s', (_label, field, to) => {
      const result = evaluate([action({ field, to, operation: null })]);

      expect(result.actions[0]!.outcome).toBe('UNREADABLE');
      expect(result.changes).toEqual({});
    });

    it('reads a lower-case currency as the upper-case code and writes that', () => {
      const result = evaluate([action({ field: 'currencyCode', to: 'usd', operation: null })]);

      expect(result.actions[0]!.outcome).toBe('APPLIED');
      expect(result.changes).toEqual({ currencyCode: 'USD' });
    });

    it('does not write an amount that is not a number', () => {
      const result = evaluate([
        action({
          to: '235.54',
          operation: { operands: [1535.54, 1300], operator: 'subtract', result: 235.54 },
        }),
      ]);

      expect(result.actions[0]!.outcome).toBe('UNREADABLE');
    });
  });

  describe('KEPT_HUMAN_CORRECTION', () => {
    it('keeps the value a person changed after step 1', () => {
      const result = evaluate(
        [action({ field: 'supplierInvoiceNumber', from: 'F-1', to: 'F-2', operation: null })],
        { ...CURRENT, supplierInvoiceNumber: 'F-1-PERSON' },
      );

      expect(result.actions[0]!.outcome).toBe('KEPT_HUMAN_CORRECTION');
      expect(result.changes).toEqual({});
    });

    it('compares amounts numerically: a decimal column text equals the number step 1 read', () => {
      expect(outcomes([action()], { ...CURRENT, totalAmount: '1535.54' })).toEqual(['APPLIED']);
      expect(outcomes([action()], { ...CURRENT, totalAmount: '1535.50' })).toEqual([
        'KEPT_HUMAN_CORRECTION',
      ]);
    });

    it('treats a missing stored value like a step 1 value that was not read', () => {
      const result = businessPartnerPortalEvaluateReconciliationActions(
        [action({ field: 'supplierTin', from: null, to: 'ESB12345678', operation: null })],
        { ...STEP_ONE, supplierTin: null },
        { ...CURRENT, supplierTin: null },
      );

      expect(result.actions[0]!.outcome).toBe('APPLIED');
    });

    it('does not decide on `from`: the model may quote it wrongly', () => {
      const result = evaluate([
        action({
          field: 'supplierInvoiceNumber',
          from: 'SOMETHING ELSE',
          to: 'F-2',
          operation: null,
        }),
      ]);

      expect(result.actions[0]!.outcome).toBe('APPLIED');
    });
  });

  describe('SUPERSEDED', () => {
    it('applies the last valid changing action of a field and supersedes the earlier ones', () => {
      const result = evaluate([
        action({
          field: 'subtotal',
          to: 210,
          operation: { operands: [221.21, 11.21], operator: 'subtract', result: 210 },
        }),
        action({
          field: 'subtotal',
          to: 199.87,
          operation: { operands: [169.87, 30], operator: 'add', result: 199.87 },
        }),
      ]);

      expect(result.actions.map((item) => item.outcome)).toEqual(['SUPERSEDED', 'APPLIED']);
      expect(result.changes).toEqual({ subtotal: 199.87 });
    });

    it('does not let an invalid later action supersede a valid earlier one', () => {
      const result = evaluate([
        action({
          field: 'subtotal',
          to: 199.87,
          operation: { operands: [169.87, 30], operator: 'add', result: 199.87 },
        }),
        action({ field: 'subtotal', to: 1, operation: null }),
      ]);

      expect(result.actions.map((item) => item.outcome)).toEqual(['APPLIED', 'INVALID_ARITHMETIC']);
      expect(result.changes).toEqual({ subtotal: 199.87 });
    });

    it('does not let a confirm supersede a correction of the same field', () => {
      const result = evaluate([
        action(),
        action({ kind: 'confirm', to: 1535.54, operation: null }),
      ]);

      expect(result.actions.map((item) => item.outcome)).toEqual(['APPLIED', 'CONFIRMED']);
    });

    it('keeps actions of different fields independent', () => {
      const result = evaluate([
        action(),
        action({ field: 'supplierInvoiceNumber', from: 'F-1', to: 'F-2', operation: null }),
      ]);

      expect(result.actions.map((item) => item.outcome)).toEqual(['APPLIED', 'APPLIED']);
      expect(result.changes).toEqual({ totalAmount: 235.54, supplierInvoiceNumber: 'F-2' });
    });
  });

  it('returns each action as answered, plus its outcome, in the order answered', () => {
    const answered = [
      action(),
      action({ kind: 'confirm', field: 'currencyCode', from: 'EUR', to: 'EUR', operation: null }),
    ];

    const result = evaluate(answered);

    expect(result.actions).toEqual([
      { ...answered[0], outcome: 'APPLIED' },
      { ...answered[1], outcome: 'CONFIRMED' },
    ]);
  });

  it('rounds an amount to cents when it writes it', () => {
    const result = evaluate([
      action({
        to: 235.544,
        operation: { operands: [1535.544, 1300], operator: 'subtract', result: 235.544 },
      }),
    ]);

    expect(result.changes).toEqual({ totalAmount: 235.54 });
  });

  it('does not mutate the actions it receives', () => {
    const answered = [action()];
    const before = structuredClone(answered);

    evaluate(answered);

    expect(answered).toEqual(before);
  });
});
