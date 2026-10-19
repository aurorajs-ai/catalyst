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
});
