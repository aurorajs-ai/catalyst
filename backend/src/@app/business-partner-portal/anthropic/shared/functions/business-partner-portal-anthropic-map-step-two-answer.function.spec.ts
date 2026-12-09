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
    });
  });

  it('accepts an answer with no header entry and no line', () => {
    expect(
      businessPartnerPortalAnthropicMapStepTwoAnswer(JSON.stringify({ header: [], lines: [] })),
    ).toEqual({ header: [], lines: [] });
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
  describe('doubt review', () => {
    // What the model sends: one flat entry per changed value, and empty texts for "none".
    const review = {
      fields: {
        header: [{ code: 'subtotal', value: '261' }],
        lines: [
          { positionNumber: 1, code: 'positionTotal', value: '261' },
          { positionNumber: 1, code: 'unitPrice', value: '261' },
          { positionNumber: 3, code: 'positionTotal', value: '5' },
        ],
        taxBreakdowns: [
          { breakdownNumber: 1, code: 'base', value: '169.87' },
          { breakdownNumber: 1, code: 'amount', value: '35.67' },
        ],
      },
      actions: [
        {
          field: 'subtotal',
          kind: 'correct',
          from: '290',
          to: '261',
          evidence: ['Total 290.00', 'IVA -29.00'],
          explanation: 'Commission deducted',
          operation: { operands: [290, 29], operator: 'subtract', result: 261 },
        },
      ],
      reconciled: true,
      humanReviewReason: '',
      reasonAnswers: [
        {
          reasonIndex: 0,
          answered: true,
          explanation: 'The cancellations belong to the excluded base: "Escluso art.15 348,00"',
        },
      ],
      lineTaxCorrections: [
        { positionNumber: 1, to: null, evidence: 'Cancellation Chg 87,00' },
        { positionNumber: 2, to: 21, evidence: 'IVA 21%' },
      ],
      removedTaxBreakdowns: [{ breakdownNumber: 3, evidence: 'Non Hotel Sup -626.80 -626.80' }],
    };
    // What the rest of the code receives: values grouped by line and row, "none" as null.
    const mapped = {
      ...review,
      fields: {
        header: review.fields.header,
        lines: [
          {
            positionNumber: 1,
            fields: [
              { code: 'positionTotal', value: '261' },
              { code: 'unitPrice', value: '261' },
            ],
          },
          { positionNumber: 3, fields: [{ code: 'positionTotal', value: '5' }] },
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
      humanReviewReason: null,
    };
    const answer = (value: unknown) => JSON.stringify({ header: [], lines: [], review: value });

    it('maps a review with its values, actions, reconciled and humanReviewReason', () => {
      expect(businessPartnerPortalAnthropicMapStepTwoAnswer(answer(review)).review).toEqual(mapped);
    });

    it('maps an empty text of an action to null, the way the stored action says "none"', () => {
      const emptied = { ...review, actions: [{ ...review.actions[0], from: '', to: '' }] };

      expect(
        businessPartnerPortalAnthropicMapStepTwoAnswer(answer(emptied)).review?.actions[0],
      ).toMatchObject({ from: null, to: null });
    });

    it('maps an empty text of a review value to null: the model found nothing, nothing replaces', () => {
      const empty = {
        ...review,
        fields: {
          header: [{ code: 'subtotal', value: '' }],
          lines: [{ positionNumber: 1, code: 'positionTotal', value: '' }],
          taxBreakdowns: [{ breakdownNumber: 1, code: 'base', value: '' }],
        },
      };

      expect(businessPartnerPortalAnthropicMapStepTwoAnswer(answer(empty)).review?.fields).toEqual({
        header: [{ code: 'subtotal', value: null }],
        lines: [{ positionNumber: 1, fields: [{ code: 'positionTotal', value: null }] }],
        taxBreakdowns: [{ breakdownNumber: 1, fields: [{ code: 'base', value: null }] }],
      });
    });

    it('keeps an empty text of a profile field as it is: its schema has null for not found', () => {
      const text = JSON.stringify({ header: [{ code: 'notes', value: '' }], lines: [] });

      expect(businessPartnerPortalAnthropicMapStepTwoAnswer(text).header).toEqual([
        { code: 'notes', value: '' },
      ]);
    });

    it('keeps the reason the model gives when the review did not reconcile', () => {
      const text = { ...review, reconciled: false, humanReviewReason: 'Missing the advance' };

      expect(
        businessPartnerPortalAnthropicMapStepTwoAnswer(answer(text)).review?.humanReviewReason,
      ).toBe('Missing the advance');
    });

    it('rejects a review without the answers to the reasons or the line tax corrections', () => {
      for (const key of ['reasonAnswers', 'lineTaxCorrections']) {
        expect(() =>
          businessPartnerPortalAnthropicMapStepTwoAnswer(answer({ ...review, [key]: undefined })),
        ).toThrow('does not match');
      }
    });

    it.each([
      ['a reason answer with a non-integer reasonIndex', { reasonIndex: 0.5 }],
      ['a reason answer whose answered is not a boolean', { answered: 'yes' }],
      ['a reason answer without explanation', { explanation: undefined }],
    ])('rejects %s', (_label, change) => {
      const bad = { ...review, reasonAnswers: [{ ...review.reasonAnswers[0], ...change }] };

      expect(() => businessPartnerPortalAnthropicMapStepTwoAnswer(answer(bad))).toThrow(
        'does not match',
      );
    });

    it.each([
      ['a correction with a non-integer positionNumber', { positionNumber: 1.5 }],
      ['a correction whose to is a text', { to: '21' }],
      ['a correction with evidence that is not a text', { evidence: ['x'] }],
    ])('rejects %s', (_label, change) => {
      const bad = {
        ...review,
        lineTaxCorrections: [{ ...review.lineTaxCorrections[0], ...change }],
      };

      expect(() => businessPartnerPortalAnthropicMapStepTwoAnswer(answer(bad))).toThrow(
        'does not match',
      );
    });

    it('reads an absent removedTaxBreakdowns as none: a step-two-v7 batch collected after the deploy', () => {
      expect(
        businessPartnerPortalAnthropicMapStepTwoAnswer(
          answer({ ...review, removedTaxBreakdowns: undefined }),
        ).review?.removedTaxBreakdowns,
      ).toEqual([]);
    });

    it.each([
      ['null', null],
      ['an object', {}],
      ['a text', 'none'],
    ])('rejects a removedTaxBreakdowns that is %s instead of a list', (_label, value) => {
      expect(() =>
        businessPartnerPortalAnthropicMapStepTwoAnswer(
          answer({ ...review, removedTaxBreakdowns: value }),
        ),
      ).toThrow('does not match');
    });

    it.each([
      ['a removal with a non-integer breakdownNumber', { breakdownNumber: 1.5 }],
      ['a removal whose breakdownNumber is a text', { breakdownNumber: '3' }],
      ['a removal with evidence that is not a text', { evidence: ['x'] }],
    ])('rejects %s', (_label, change) => {
      const bad = {
        ...review,
        removedTaxBreakdowns: [{ ...review.removedTaxBreakdowns[0], ...change }],
      };

      expect(() => businessPartnerPortalAnthropicMapStepTwoAnswer(answer(bad))).toThrow(
        'does not match',
      );
    });

    it('leaves review out when the model answers null or omits it', () => {
      expect(businessPartnerPortalAnthropicMapStepTwoAnswer(answer(null))).toEqual({
        header: [],
        lines: [],
      });
    });

    it.each([
      ['a review that is not an object', 'x'],
      ['a review without fields', { ...review, fields: undefined }],
      ['actions that are not a list', { ...review, actions: {} }],
      [
        'a line value without an integer positionNumber',
        {
          ...review,
          fields: { ...review.fields, lines: [{ positionNumber: 1.5, code: 'x', value: '1' }] },
        },
      ],
      [
        'taxBreakdowns that are not a list',
        { ...review, fields: { ...review.fields, taxBreakdowns: {} } },
      ],
      [
        'a tax breakdown without an integer breakdownNumber',
        {
          ...review,
          fields: {
            ...review.fields,
            taxBreakdowns: [{ breakdownNumber: 1.5, code: 'base', value: '1' }],
          },
        },
      ],
      ['reconciled that is not a boolean', { ...review, reconciled: 'yes' }],
      ['a humanReviewReason that is a number', { ...review, humanReviewReason: 3 }],
      [
        'an unknown action kind',
        { ...review, actions: [{ ...review.actions[0], kind: 'invent' }] },
      ],
      [
        'evidence that is not a list of texts',
        { ...review, actions: [{ ...review.actions[0], evidence: [1] }] },
      ],
      [
        'an unknown operator',
        {
          ...review,
          actions: [
            { ...review.actions[0], operation: { operands: [1], operator: 'multiply', result: 1 } },
          ],
        },
      ],
      [
        'operands that are not numbers',
        {
          ...review,
          actions: [
            { ...review.actions[0], operation: { operands: ['1'], operator: 'add', result: 1 } },
          ],
        },
      ],
      [
        'an action without operation',
        { ...review, actions: [{ ...review.actions[0], operation: undefined }] },
      ],
    ])('rejects %s', (_label, value) => {
      expect(() => businessPartnerPortalAnthropicMapStepTwoAnswer(answer(value))).toThrow(
        'does not match',
      );
    });
  });
});
