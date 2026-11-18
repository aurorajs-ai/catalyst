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
    const review = {
      fields: {
        header: [{ code: 'subtotal', value: '261' }],
        lines: [{ positionNumber: 1, fields: [{ code: 'positionTotal', value: '261' }] }],
        taxBreakdowns: [{ breakdownNumber: 1, fields: [{ code: 'base', value: '169.87' }] }],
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
      humanReviewReason: null,
      reasonAnswers: [
        {
          reasonIndex: 0,
          answered: true,
          evidence: ['Escluso art.15 348,00'],
          explanation: 'The cancellations belong to the excluded base',
        },
      ],
      lineTaxCorrections: [
        { positionNumber: 1, from: 10, to: null, evidence: ['Cancellation Chg 87,00'] },
        { positionNumber: 2, from: 10, to: 21, evidence: ['IVA 21%'] },
      ],
    };
    const answer = (value: unknown) => JSON.stringify({ header: [], lines: [], review: value });

    it('maps a review with its values, actions, reconciled and humanReviewReason', () => {
      expect(businessPartnerPortalAnthropicMapStepTwoAnswer(answer(review)).review).toEqual(review);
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
      ['a reason answer with evidence that is not a list of texts', { evidence: [1] }],
      ['a reason answer without explanation', { explanation: undefined }],
    ])('rejects %s', (_label, change) => {
      const bad = { ...review, reasonAnswers: [{ ...review.reasonAnswers[0], ...change }] };

      expect(() => businessPartnerPortalAnthropicMapStepTwoAnswer(answer(bad))).toThrow(
        'does not match',
      );
    });

    it.each([
      ['a correction with a non-integer positionNumber', { positionNumber: 1.5 }],
      ['a correction whose from is a text', { from: '10' }],
      ['a correction whose to is a text', { to: '21' }],
      ['a correction with evidence that is not a list of texts', { evidence: 'x' }],
    ])('rejects %s', (_label, change) => {
      const bad = {
        ...review,
        lineTaxCorrections: [{ ...review.lineTaxCorrections[0], ...change }],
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
        'taxBreakdowns that are not a list',
        { ...review, fields: { ...review.fields, taxBreakdowns: {} } },
      ],
      [
        'a tax breakdown without an integer breakdownNumber',
        {
          ...review,
          fields: { ...review.fields, taxBreakdowns: [{ breakdownNumber: 1.5, fields: [] }] },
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
