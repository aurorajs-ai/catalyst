import { businessPartnerPortalMapStepTwoAnswer } from './business-partner-portal-map-step-two-answer.function.js';

const map = (output: unknown) => businessPartnerPortalMapStepTwoAnswer(output as never);

describe('businessPartnerPortalMapStepTwoAnswer', () => {
  it('maps a fields answer to the port answer, with no review', () => {
    const output = {
      header: [
        { code: 'agencyCode', value: 'MAD01' },
        { code: 'supplierTin', value: null },
        { code: 'services', value: ['BAGGAGE', 'MEAL'] },
        { code: 'notes', value: '' },
      ],
      lines: [{ positionNumber: 1, fields: [{ code: 'locator', value: 'XK29QZ' }] }],
    };

    expect(map(output)).toStrictEqual(output);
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
    const answer = (value: unknown) => ({ header: [], lines: [], review: value });

    it('maps a review with its values, actions, reconciled and humanReviewReason', () => {
      expect(map(answer(review)).review).toEqual(mapped);
    });

    it('maps an empty text of an action to null, the way the stored action says "none"', () => {
      const emptied = { ...review, actions: [{ ...review.actions[0], from: '', to: '' }] };

      expect(map(answer(emptied)).review?.actions[0]).toMatchObject({ from: null, to: null });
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

      expect(map(answer(empty)).review?.fields).toEqual({
        header: [{ code: 'subtotal', value: null }],
        lines: [{ positionNumber: 1, fields: [{ code: 'positionTotal', value: null }] }],
        taxBreakdowns: [{ breakdownNumber: 1, fields: [{ code: 'base', value: null }] }],
      });
    });

    it('keeps the reason the model gives when the review did not reconcile', () => {
      const text = { ...review, reconciled: false, humanReviewReason: 'Missing the advance' };

      expect(map(answer(text)).review?.humanReviewReason).toBe('Missing the advance');
    });
  });
});
