import { businessPartnerPortalAnthropicMapStepTwoAnswer } from './business-partner-portal-anthropic-map-step-two-answer.function.js';

describe('businessPartnerPortalAnthropicMapStepTwoAnswer', () => {
  it('maps a valid answer to the port answer', () => {
    const text = JSON.stringify({
      header: [
        { code: 'agencyCode', value: 'MAD01' },
        { code: 'supplierTin', value: null },
      ],
      lines: [
        { positionNumber: 1, fields: [{ code: 'locator', value: 'XK29QZ' }] },
        { positionNumber: 2, fields: [{ code: 'locator', value: null }] },
      ],
    });

    expect(businessPartnerPortalAnthropicMapStepTwoAnswer(text)).toEqual({
      header: [
        { code: 'agencyCode', value: 'MAD01' },
        { code: 'supplierTin', value: null },
      ],
      lines: [
        { positionNumber: 1, fields: [{ code: 'locator', value: 'XK29QZ' }] },
        { positionNumber: 2, fields: [{ code: 'locator', value: null }] },
      ],
      reconciliation: null,
    });
  });

  it('keeps a list of texts as a list: the answer of a MULTISELECT field', () => {
    const text = JSON.stringify({
      header: [{ code: 'services', value: ['BAGGAGE', 'MEAL'] }],
      lines: [{ positionNumber: 1, fields: [{ code: 'services', value: [] }] }],
    });

    expect(businessPartnerPortalAnthropicMapStepTwoAnswer(text)).toEqual({
      header: [{ code: 'services', value: ['BAGGAGE', 'MEAL'] }],
      lines: [{ positionNumber: 1, fields: [{ code: 'services', value: [] }] }],
      reconciliation: null,
    });
  });

  it('keeps an entry without a value as null instead of dropping it', () => {
    const text = JSON.stringify({
      header: [{ code: 'agencyCode' }],
      lines: [{ positionNumber: 1, fields: [{ code: 'locator' }] }],
    });

    expect(businessPartnerPortalAnthropicMapStepTwoAnswer(text)).toEqual({
      header: [{ code: 'agencyCode', value: null }],
      lines: [{ positionNumber: 1, fields: [{ code: 'locator', value: null }] }],
      reconciliation: null,
    });
  });

  it('accepts an answer with no header entry and no line', () => {
    expect(
      businessPartnerPortalAnthropicMapStepTwoAnswer(JSON.stringify({ header: [], lines: [] })),
    ).toEqual({ header: [], lines: [], reconciliation: null });
  });

  it('rejects text that is not JSON', () => {
    expect(() => businessPartnerPortalAnthropicMapStepTwoAnswer('not json {')).toThrow(
      'not valid JSON',
    );
  });

  it.each([
    ['an array instead of an object', []],
    ['a missing header', { lines: [] }],
    ['a missing lines', { header: [] }],
    ['a header that is not a list', { header: {}, lines: [] }],
    ['an entry without a code', { header: [{ value: 'x' }], lines: [] }],
    ['an entry whose code is not text', { header: [{ code: 5, value: 'x' }], lines: [] }],
    ['a numeric value', { header: [{ code: 'a', value: 5 }], lines: [] }],
    ['a boolean value', { header: [{ code: 'a', value: true }], lines: [] }],
    ['a list with a non-text item', { header: [{ code: 'a', value: ['x', 3] }], lines: [] }],
    ['a list with a null item', { header: [{ code: 'a', value: ['x', null] }], lines: [] }],
    ['an object value', { header: [{ code: 'a', value: { x: 1 } }], lines: [] }],
    ['a line without positionNumber', { header: [], lines: [{ fields: [] }] }],
    [
      'a positionNumber that is not an integer',
      { header: [], lines: [{ positionNumber: 1.5, fields: [] }] },
    ],
    ['a positionNumber that is text', { header: [], lines: [{ positionNumber: '1', fields: [] }] }],
    [
      'a line whose fields are not a list',
      { header: [], lines: [{ positionNumber: 1, fields: 3 }] },
    ],
  ])('rejects %s', (_label, answer) => {
    expect(() => businessPartnerPortalAnthropicMapStepTwoAnswer(JSON.stringify(answer))).toThrow(
      'does not match',
    );
  });
  describe('reconciliation', () => {
    const answered = (reconciliation: unknown) =>
      JSON.stringify({ header: [], lines: [], reconciliation });

    const action = {
      field: 'totalAmount',
      kind: 'correct',
      from: 1535.54,
      to: 235.54,
      operation: { operands: [1535.54, 1300], operator: 'subtract', result: 235.54 },
      evidence: ['Total 1535.54', 'Advance D24/26 1300.00'],
      explanation: '1300.00 is an advance already invoiced',
    };
    const values = {
      supplierInvoiceNumber: 'F-1',
      invoiceDate: '2026-10-01',
      supplierTin: null,
      currencyCode: 'EUR',
      subtotal: 195,
      taxAmount: 40.54,
      totalAmount: 235.54,
    };

    it('parses the actions with their operation, evidence list and explanation', () => {
      const result = businessPartnerPortalAnthropicMapStepTwoAnswer(
        answered({ actions: [action], reconciled: true, humanReviewReason: null, values }),
      );

      expect(result.reconciliation).toEqual({
        actions: [action],
        reconciled: true,
        humanReviewReason: null,
        values,
      });
    });

    it('keeps an action without operation as null and an amount `from` or `to` of any scalar type', () => {
      const confirm = {
        field: 'supplierInvoiceNumber',
        kind: 'confirm',
        from: 'F-1',
        to: 'F-1',
        operation: null,
        evidence: [],
        explanation: 'Printed top right',
      };

      const result = businessPartnerPortalAnthropicMapStepTwoAnswer(
        answered({ actions: [confirm], reconciled: false, humanReviewReason: 'Missing', values }),
      );

      expect(result.reconciliation?.actions[0]).toEqual(confirm);
      expect(result.reconciliation?.reconciled).toBe(false);
      expect(result.reconciliation?.humanReviewReason).toBe('Missing');
    });

    it('reads an absent or null reconciliation as none', () => {
      expect(
        businessPartnerPortalAnthropicMapStepTwoAnswer(JSON.stringify({ header: [], lines: [] }))
          .reconciliation,
      ).toBeNull();
      expect(
        businessPartnerPortalAnthropicMapStepTwoAnswer(answered(null)).reconciliation,
      ).toBeNull();
    });

    it.each([
      [
        'actions that are not a list',
        { actions: {}, reconciled: true, humanReviewReason: null, values },
      ],
      ['a missing reconciled flag', { actions: [], humanReviewReason: null, values }],
      [
        'values that are not an object',
        { actions: [], reconciled: true, humanReviewReason: null, values: [] },
      ],
      [
        'an action without field',
        {
          actions: [{ ...action, field: undefined }],
          reconciled: true,
          humanReviewReason: null,
          values,
        },
      ],
      [
        'an action kind that does not exist',
        {
          actions: [{ ...action, kind: 'invent' }],
          reconciled: true,
          humanReviewReason: null,
          values,
        },
      ],
      [
        'evidence that is not a list of texts',
        {
          actions: [{ ...action, evidence: 'Total' }],
          reconciled: true,
          humanReviewReason: null,
          values,
        },
      ],
      [
        'an operator that does not exist',
        {
          actions: [{ ...action, operation: { operands: [1], operator: 'multiply', result: 1 } }],
          reconciled: true,
          humanReviewReason: null,
          values,
        },
      ],
      [
        'operands that are not numbers',
        {
          actions: [{ ...action, operation: { operands: ['1'], operator: 'add', result: 1 } }],
          reconciled: true,
          humanReviewReason: null,
          values,
        },
      ],
    ])('rejects %s', (_label, reconciliation) => {
      expect(() =>
        businessPartnerPortalAnthropicMapStepTwoAnswer(answered(reconciliation)),
      ).toThrow('does not match the expected shape');
    });
  });
});
