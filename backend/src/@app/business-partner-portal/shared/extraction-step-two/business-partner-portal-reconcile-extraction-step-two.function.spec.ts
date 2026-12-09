import {
  BusinessPartnerPortalExtractionFieldOriginEnum as Origin,
  BusinessPartnerPortalExtractionFieldScopeEnum as Scope,
} from '@api/graphql.js';
import type { BusinessPartnerPortalExtractionStepTwoDecisionField } from './business-partner-portal-extraction-step-two-decision.types.js';
import type {
  BusinessPartnerPortalExtractionStepTwoCurrentValues,
  BusinessPartnerPortalExtractionStepTwoCustomFieldDefinition,
  BusinessPartnerPortalExtractionStepTwoSnapshot,
} from './business-partner-portal-extraction-step-two-values.types.js';
import type { BusinessPartnerPortalExtractionStepTwoAnswer } from './business-partner-portal-extraction-step-two.types.js';
import { businessPartnerPortalReconcileExtractionStepTwo } from './business-partner-portal-reconcile-extraction-step-two.function.js';

const field = (
  scope: Scope,
  origin: Origin,
  code: string,
): BusinessPartnerPortalExtractionStepTwoDecisionField => ({
  scope,
  origin,
  code,
  dictionaryContext: null,
  profileContext: null,
  admittedValues: [],
  choices: null,
  isRequired: false,
});

const headerFixed = (code: string) => field(Scope.HEADER, Origin.FIXED, code);
const headerCustom = (code: string) => field(Scope.HEADER, Origin.CUSTOM, code);
const lineFixed = (code: string) => field(Scope.LINE, Origin.FIXED, code);
const lineCustom = (code: string) => field(Scope.LINE, Origin.CUSTOM, code);

const snapshot = (
  overrides: Partial<BusinessPartnerPortalExtractionStepTwoSnapshot> = {},
): BusinessPartnerPortalExtractionStepTwoSnapshot => ({
  header: {
    invoiceDate: '2026-10-01',
    supplierInvoiceNumber: 'F-1',
  },
  positions: [
    {
      position: { positionNumber: 1, description: 'Flight', quantity: 1 },
    },
    {
      position: { positionNumber: 2, description: 'Hotel', quantity: 2 },
    },
  ],
  extraFields: [{ name: 'agencyCode', value: 'MAD01' }],
  ...overrides,
});

const current = (
  overrides: Partial<BusinessPartnerPortalExtractionStepTwoCurrentValues> = {},
): BusinessPartnerPortalExtractionStepTwoCurrentValues => ({
  header: {
    fixed: { invoiceDate: '2026-10-01', supplierInvoiceNumber: 'F-1' },
    custom: { agencyCode: 'MAD01' },
  },
  positions: [
    {
      id: 'pos-1',
      positionNumber: 1,
      fixed: { description: 'Flight', quantity: 1 },
      custom: {},
    },
    {
      id: 'pos-2',
      positionNumber: 2,
      fixed: { description: 'Hotel', quantity: 2 },
      custom: { locator: 'OLD' },
    },
  ],
  taxBreakdowns: [],
  ...overrides,
});

const answer = (
  partial: Partial<BusinessPartnerPortalExtractionStepTwoAnswer> = {},
): BusinessPartnerPortalExtractionStepTwoAnswer => ({ header: [], lines: [], ...partial });

const CABIN_OPTIONS = [
  { id: 'opt-eco', code: 'ECONOMY' },
  { id: 'opt-biz', code: 'BUSINESS' },
];
const SERVICE_OPTIONS = [
  { id: 'opt-bag', code: 'BAGGAGE' },
  { id: 'opt-meal', code: 'MEAL' },
  { id: 'opt-wifi', code: 'WIFI' },
];

const CUSTOM_FIELDS: Record<string, BusinessPartnerPortalExtractionStepTwoCustomFieldDefinition> = {
  'HEADER:agencyCode': { type: 'TEXT', options: [] },
  'HEADER:visits': { type: 'NUMBER', options: [] },
  'HEADER:approved': { type: 'BOOLEAN', options: [] },
  'HEADER:kind': { type: 'UNSUPPORTED', options: [] },
  'HEADER:secret': { type: 'ENCRYPTED', options: [] },
  'HEADER:cabinClass': { type: 'SELECT', options: CABIN_OPTIONS },
  'HEADER:services': { type: 'MULTISELECT', options: SERVICE_OPTIONS },
  'LINE:locator': { type: 'TEXT', options: [] },
  'LINE:secret': { type: 'ENCRYPTED', options: [] },
  'LINE:cabinClass': { type: 'SELECT', options: CABIN_OPTIONS },
};

const reconcile = (
  overrides: Partial<Parameters<typeof businessPartnerPortalReconcileExtractionStepTwo>[0]> = {},
) =>
  businessPartnerPortalReconcileExtractionStepTwo({
    requestedFields: [headerFixed('invoiceDate')],
    current: current(),
    snapshot: snapshot(),
    answer: answer(),
    customFields: CUSTOM_FIELDS,
    ...overrides,
  });

const headerAnswer = (code: string, value: string | string[] | null) =>
  answer({ header: [{ code, value }] });

describe('businessPartnerPortalReconcileExtractionStepTwo', () => {
  describe('header fixed fields', () => {
    it('REPLACES an unchanged value and marks the field discrepant', () => {
      const result = reconcile({ answer: headerAnswer('invoiceDate', '2026-10-02') });

      expect(result.writes.header.fixed).toEqual({ invoiceDate: '2026-10-02' });
      expect(result.entries).toEqual([
        {
          scope: Scope.HEADER,
          origin: Origin.FIXED,
          code: 'invoiceDate',
          positionId: null,
          positionNumber: null,
          stepOneValue: '2026-10-01',
          stepTwoValue: '2026-10-02',
          discardedValues: [],
          outcome: 'REPLACED',
          isDiscrepant: true,
        },
      ]);
    });

    it('FILLS the original invoice number of a credit note, which step 1 never reads', () => {
      const result = reconcile({
        requestedFields: [headerFixed('originalSupplierInvoiceNumber')],
        answer: headerAnswer('originalSupplierInvoiceNumber', ' F-2026/0007 '),
      });

      expect(result.writes.header.fixed).toEqual({ originalSupplierInvoiceNumber: 'F-2026/0007' });
      expect(result.entries[0]).toMatchObject({
        code: 'originalSupplierInvoiceNumber',
        stepOneValue: null,
        stepTwoValue: 'F-2026/0007',
        outcome: 'REPLACED',
        isDiscrepant: false,
      });
    });

    it('does not write an original invoice number longer than its 64-character column', () => {
      const result = reconcile({
        requestedFields: [headerFixed('originalSupplierInvoiceNumber')],
        answer: headerAnswer('originalSupplierInvoiceNumber', 'F'.repeat(65)),
      });

      expect(result.writes.header.fixed).toEqual({});
      expect(result.entries[0]).toMatchObject({ outcome: 'NOT_FOUND' });
    });

    it('KEEPS a human correction: the current value differs from what step 1 extracted', () => {
      const result = reconcile({
        requestedFields: [headerFixed('supplierInvoiceNumber')],
        current: current({
          header: { fixed: { supplierInvoiceNumber: 'F-1-CORRECTED' }, custom: {} },
        }),
        answer: headerAnswer('supplierInvoiceNumber', 'F-77'),
      });

      expect(result.writes.header.fixed).toEqual({});
      expect(result.entries[0]).toMatchObject({
        outcome: 'KEPT_HUMAN_CORRECTION',
        stepOneValue: 'F-1',
        stepTwoValue: 'F-77',
        isDiscrepant: true,
      });
    });

    it('is EQUAL when the answer already matches the current value, with no write', () => {
      const result = reconcile({ answer: headerAnswer('invoiceDate', '2026-10-01') });

      expect(result.writes.header.fixed).toEqual({});
      expect(result.entries[0]).toMatchObject({ outcome: 'EQUAL', isDiscrepant: false });
    });

    it('is EQUAL, and still discrepant, when a reviewer already typed what step 2 reads', () => {
      const result = reconcile({
        current: current({ header: { fixed: { invoiceDate: '2026-10-05' }, custom: {} } }),
        answer: headerAnswer('invoiceDate', '2026-10-05'),
      });

      expect(result.entries[0]).toMatchObject({ outcome: 'EQUAL', isDiscrepant: true });
    });

    it.each([
      ['a missing answer', answer()],
      ['a null value', headerAnswer('invoiceDate', null)],
      ['a blank value', headerAnswer('invoiceDate', '   ')],
    ])('is NOT_FOUND for %s, and keeps the current value', (_label, noAnswer) => {
      const result = reconcile({ answer: noAnswer });

      expect(result.writes.header.fixed).toEqual({});
      expect(result.entries[0]).toMatchObject({
        outcome: 'NOT_FOUND',
        stepTwoValue: null,
        isDiscrepant: false,
      });
    });

    it('is NOT_FOUND with the raw text kept when the value cannot be converted to the field type', () => {
      const result = reconcile({ answer: headerAnswer('invoiceDate', 'next Tuesday') });

      expect(result.writes.header.fixed).toEqual({});
      expect(result.entries[0]).toMatchObject({
        outcome: 'NOT_FOUND',
        stepTwoValue: 'next Tuesday',
        isDiscrepant: false,
      });
    });

    it.each(['2026-02-30', '2026-13-01', '01/10/2026'])('does not accept %s as a date', (value) => {
      expect(reconcile({ answer: headerAnswer('invoiceDate', value) }).entries[0]).toMatchObject({
        outcome: 'NOT_FOUND',
        stepTwoValue: value,
      });
    });

    it('compares numbers numerically, so a decimal text of the same amount is EQUAL', () => {
      const result = reconcile({
        requestedFields: [headerFixed('subtotal')],
        current: current({ header: { fixed: { subtotal: '100.00' }, custom: {} } }),
        snapshot: snapshot({
          header: { subtotal: 100 },
        }),
        answer: headerAnswer('subtotal', '100'),
      });

      expect(result.entries[0]).toMatchObject({ outcome: 'EQUAL', isDiscrepant: false });
    });

    it('writes a number as a number', () => {
      const result = reconcile({
        requestedFields: [headerFixed('subtotal')],
        current: current({ header: { fixed: { subtotal: 100 }, custom: {} } }),
        snapshot: snapshot({ header: { subtotal: 100 } }),
        answer: headerAnswer('subtotal', '120.5'),
      });

      expect(result.writes.header.fixed).toEqual({ subtotal: 120.5 });
    });

    it('compares texts trimmed but case-sensitive', () => {
      const trimmed = reconcile({
        requestedFields: [headerFixed('supplierInvoiceNumber')],
        answer: headerAnswer('supplierInvoiceNumber', '  F-1  '),
      });
      const otherCase = reconcile({
        requestedFields: [headerFixed('supplierInvoiceNumber')],
        answer: headerAnswer('supplierInvoiceNumber', 'f-1'),
      });

      expect(trimmed.entries[0]).toMatchObject({ outcome: 'EQUAL' });
      expect(otherCase.entries[0]).toMatchObject({ outcome: 'REPLACED', isDiscrepant: true });
    });

    it('reads a Date column value as its calendar day', () => {
      const result = reconcile({
        current: current({
          header: { fixed: { invoiceDate: new Date('2026-10-01T00:00:00.000Z') }, custom: {} },
        }),
        answer: headerAnswer('invoiceDate', '2026-10-01'),
      });

      expect(result.entries[0]).toMatchObject({ outcome: 'EQUAL' });
    });

    it('treats a field with no extracted value as extracted empty: a gap step 2 filled is not a discrepancy', () => {
      const result = reconcile({
        requestedFields: [headerFixed('dueDate')],
        current: current({ header: { fixed: { dueDate: null }, custom: {} } }),
        answer: headerAnswer('dueDate', '2026-11-01'),
      });

      expect(result.writes.header.fixed).toEqual({ dueDate: '2026-11-01' });
      expect(result.entries[0]).toMatchObject({
        outcome: 'REPLACED',
        stepOneValue: null,
        isDiscrepant: false,
      });
    });

    it('reads a fixed code it does not know as unsupported: never written', () => {
      const result = reconcile({
        requestedFields: [headerFixed('somethingNew')],
        answer: headerAnswer('somethingNew', 'x'),
      });

      expect(result.writes.header.fixed).toEqual({});
      expect(result.entries[0]).toMatchObject({ outcome: 'NOT_FOUND', stepTwoValue: 'x' });
    });
  });

  describe('header custom fields', () => {
    it('compares against the snapshot extraFields, not against the fixed columns', () => {
      const result = reconcile({
        requestedFields: [headerCustom('agencyCode')],
        answer: headerAnswer('agencyCode', 'BCN02'),
      });

      expect(result.writes.header.custom).toEqual({ agencyCode: 'BCN02' });
      expect(result.entries[0]).toMatchObject({
        origin: Origin.CUSTOM,
        stepOneValue: 'MAD01',
        outcome: 'REPLACED',
        isDiscrepant: true,
      });
    });

    it('keeps a reviewer value for a custom field too', () => {
      const result = reconcile({
        requestedFields: [headerCustom('agencyCode')],
        current: current({ header: { fixed: {}, custom: { agencyCode: 'TYPED' } } }),
        answer: headerAnswer('agencyCode', 'BCN02'),
      });

      expect(result.writes.header.custom).toEqual({});
      expect(result.entries[0]).toMatchObject({ outcome: 'KEPT_HUMAN_CORRECTION' });
    });

    it('treats the field as extracted empty when the snapshot has no extraFields', () => {
      const { extraFields: _omitted, ...withoutExtraFields } = snapshot();
      const filled = reconcile({
        requestedFields: [headerCustom('agencyCode')],
        snapshot: withoutExtraFields,
        current: current({ header: { fixed: {}, custom: {} } }),
        answer: headerAnswer('agencyCode', 'BCN02'),
      });
      const typedByAPerson = reconcile({
        requestedFields: [headerCustom('agencyCode')],
        snapshot: withoutExtraFields,
        answer: headerAnswer('agencyCode', 'BCN02'),
      });

      expect(filled.entries[0]).toMatchObject({
        outcome: 'REPLACED',
        stepOneValue: null,
        isDiscrepant: false,
      });
      // A value is there but step 1 extracted nothing: somebody wrote it, so it stays.
      expect(typedByAPerson.entries[0]).toMatchObject({ outcome: 'KEPT_HUMAN_CORRECTION' });
    });

    it('converts the answer to the type of the definition', () => {
      const result = reconcile({
        requestedFields: [headerCustom('visits'), headerCustom('approved')],
        snapshot: snapshot({ extraFields: [] }),
        current: current({ header: { fixed: {}, custom: { visits: null, approved: null } } }),
        answer: answer({
          header: [
            { code: 'visits', value: '3' },
            { code: 'approved', value: 'TRUE' },
          ],
        }),
      });

      expect(result.writes.header.custom).toEqual({ visits: 3, approved: true });
    });

    it('does not write a value the definition type rejects, and keeps its raw text', () => {
      const result = reconcile({
        requestedFields: [headerCustom('visits'), headerCustom('kind')],
        snapshot: snapshot({ extraFields: [] }),
        current: current({ header: { fixed: {}, custom: {} } }),
        answer: answer({
          header: [
            { code: 'visits', value: 'many' },
            { code: 'kind', value: 'VIP' },
          ],
        }),
      });

      expect(result.writes.header.custom).toEqual({});
      expect(
        result.entries.map((entry) => [entry.code, entry.outcome, entry.stepTwoValue]),
      ).toEqual([
        ['visits', 'NOT_FOUND', 'many'],
        ['kind', 'NOT_FOUND', 'VIP'],
      ]);
    });
  });

  describe('SELECT custom fields', () => {
    const cabin = headerCustom('cabinClass');
    const withCurrent = (stored: unknown, extracted: string | null) => ({
      requestedFields: [cabin],
      snapshot: snapshot({
        extraFields: extracted === null ? [] : [{ name: 'cabinClass', value: extracted }],
      }),
      current: current({ header: { fixed: {}, custom: { cabinClass: stored } } }),
    });

    it('writes an answer equal to an active option code as that option id', () => {
      const result = reconcile({
        ...withCurrent('opt-eco', 'ECONOMY'),
        answer: headerAnswer('cabinClass', 'BUSINESS'),
      });

      expect(result.writes.header.custom).toEqual({ cabinClass: 'opt-biz' });
      expect(result.entries[0]).toMatchObject({
        outcome: 'REPLACED',
        stepOneValue: 'ECONOMY',
        stepTwoValue: 'BUSINESS',
        isDiscrepant: true,
      });
    });

    it('fills an empty SELECT field and takes the code into the snapshot ', () => {
      const result = reconcile({
        ...withCurrent(null, null),
        answer: headerAnswer('cabinClass', 'ECONOMY'),
      });

      expect(result.writes.header.custom).toEqual({ cabinClass: 'opt-eco' });
      expect(result.entries[0]).toMatchObject({ outcome: 'REPLACED', isDiscrepant: false });
      expect(result.snapshot?.extraFields).toEqual([{ name: 'cabinClass', value: 'ECONOMY' }]);
    });

    it('compares in code space: the stored option id equals the answered code, so it is EQUAL', () => {
      const result = reconcile({
        ...withCurrent('opt-eco', 'ECONOMY'),
        answer: headerAnswer('cabinClass', ' ECONOMY '),
      });

      expect(result.entries[0]).toMatchObject({ outcome: 'EQUAL', isDiscrepant: false });
      expect(result.writes.header.custom).toEqual({});
    });

    it('keeps a reviewer choice: the stored option differs from what step 1 read', () => {
      const result = reconcile({
        ...withCurrent('opt-biz', 'ECONOMY'),
        answer: headerAnswer('cabinClass', 'ECONOMY'),
      });

      expect(result.entries[0]).toMatchObject({
        outcome: 'KEPT_HUMAN_CORRECTION',
        isDiscrepant: false,
      });
      expect(result.writes.header.custom).toEqual({});

      const typedByAPerson = reconcile({
        ...withCurrent('opt-biz', null),
        answer: headerAnswer('cabinClass', 'ECONOMY'),
      });
      expect(typedByAPerson.entries[0]).toMatchObject({ outcome: 'KEPT_HUMAN_CORRECTION' });
      expect(typedByAPerson.writes.header.custom).toEqual({});
    });

    it.each(['FIRST', 'economy', ''])(
      'is NOT_FOUND with the raw text in the trace for %j, and writes nothing',
      (answerText) => {
        const result = reconcile({
          ...withCurrent('opt-eco', 'ECONOMY'),
          answer: headerAnswer('cabinClass', answerText),
        });

        expect(result.writes.header.custom).toEqual({});
        expect(result.entries[0]).toMatchObject({
          outcome: 'NOT_FOUND',
          stepTwoValue: answerText === '' ? null : answerText,
        });
      },
    );

    it('is NOT_FOUND when the answer is a list for a single-choice field', () => {
      const result = reconcile({
        ...withCurrent(null, null),
        answer: headerAnswer('cabinClass', ['ECONOMY', 'BUSINESS']),
      });

      expect(result.writes.header.custom).toEqual({});
      expect(result.entries[0]).toMatchObject({
        outcome: 'NOT_FOUND',
        stepTwoValue: ['ECONOMY', 'BUSINESS'],
      });
    });

    it('works on a line field too, per position', () => {
      const result = reconcile({
        requestedFields: [field(Scope.LINE, Origin.CUSTOM, 'cabinClass')],
        current: current({
          positions: [{ id: 'pos-1', positionNumber: 1, fixed: {}, custom: {} }],
        }),
        answer: answer({
          lines: [{ positionNumber: 1, fields: [{ code: 'cabinClass', value: 'BUSINESS' }] }],
        }),
      });

      expect(result.writes.positions).toEqual([
        { positionId: 'pos-1', positionNumber: 1, fixed: {}, custom: { cabinClass: 'opt-biz' } },
      ]);
    });
  });

  describe('MULTISELECT custom fields', () => {
    const services = headerCustom('services');
    const withCurrent = (stored: unknown, extracted: string | null) => ({
      requestedFields: [services],
      snapshot: snapshot({
        extraFields: extracted === null ? [] : [{ name: 'services', value: extracted }],
      }),
      current: current({ header: { fixed: {}, custom: { services: stored } } }),
    });

    it('keeps the codes that match an active option, writes their ids and discards the rest', () => {
      const result = reconcile({
        ...withCurrent(null, null),
        answer: headerAnswer('services', ['MEAL', 'LOUNGE', 'BAGGAGE', 'MEAL']),
      });

      expect(result.writes.header.custom).toEqual({ services: ['opt-meal', 'opt-bag'] });
      expect(result.entries[0]).toMatchObject({
        outcome: 'REPLACED',
        stepTwoValue: ['MEAL', 'BAGGAGE'],
        discardedValues: ['LOUNGE'],
        isDiscrepant: false,
      });
    });

    it('accepts a single text as a list of one', () => {
      const result = reconcile({
        ...withCurrent(null, null),
        answer: headerAnswer('services', 'WIFI'),
      });

      expect(result.writes.header.custom).toEqual({ services: ['opt-wifi'] });
    });

    it('is NOT_FOUND, writing nothing, when no code is valid, and records every discarded one', () => {
      const result = reconcile({
        ...withCurrent(['opt-bag'], 'BAGGAGE'),
        answer: headerAnswer('services', ['LOUNGE', 'SPA']),
      });

      expect(result.writes.header.custom).toEqual({});
      expect(result.entries[0]).toMatchObject({
        outcome: 'NOT_FOUND',
        stepTwoValue: ['LOUNGE', 'SPA'],
        discardedValues: ['LOUNGE', 'SPA'],
      });
    });

    it('compares as a set: the order does not matter', () => {
      const result = reconcile({
        ...withCurrent(['opt-bag', 'opt-meal'], 'BAGGAGE, MEAL'),
        answer: headerAnswer('services', ['MEAL', 'BAGGAGE']),
      });

      expect(result.entries[0]).toMatchObject({ outcome: 'EQUAL', isDiscrepant: false });
      expect(result.writes.header.custom).toEqual({});
    });

    it('replaces when the stored set still equals what step 1 read, and marks it discrepant', () => {
      const result = reconcile({
        ...withCurrent(['opt-bag'], 'BAGGAGE'),
        answer: headerAnswer('services', ['BAGGAGE', 'MEAL']),
      });

      expect(result.writes.header.custom).toEqual({ services: ['opt-bag', 'opt-meal'] });
      expect(result.entries[0]).toMatchObject({ outcome: 'REPLACED', isDiscrepant: true });
      expect(result.snapshot?.extraFields).toEqual([{ name: 'services', value: 'BAGGAGE,MEAL' }]);
    });

    it('keeps a reviewer set', () => {
      const result = reconcile({
        ...withCurrent(['opt-wifi'], 'BAGGAGE'),
        answer: headerAnswer('services', ['BAGGAGE', 'MEAL']),
      });

      expect(result.writes.header.custom).toEqual({});
      expect(result.entries[0]).toMatchObject({ outcome: 'KEPT_HUMAN_CORRECTION' });
    });

    it('reports no discarded values for a field that has none to discard', () => {
      expect(
        reconcile({ answer: headerAnswer('invoiceDate', '2026-10-02') }).entries[0],
      ).toMatchObject({
        discardedValues: [],
      });
    });
  });

  describe('NOT_FOUND never writes, whatever the type', () => {
    it.each([
      ['a fixed text', headerFixed('supplierInvoiceNumber'), 'F-1', 'F-1'],
      ['a fixed date', headerFixed('invoiceDate'), '2026-10-01', '2026-10-01'],
      ['a custom text', headerCustom('agencyCode'), 'MAD01', 'MAD01'],
      ['a custom number', headerCustom('visits'), 4, '4'],
      ['a custom boolean', headerCustom('approved'), true, 'true'],
      ['an unsupported custom field', headerCustom('kind'), 'VIP', 'VIP'],
      ['a single choice', headerCustom('cabinClass'), 'opt-eco', 'ECONOMY'],
      ['a multiple choice', headerCustom('services'), ['opt-bag'], 'BAGGAGE'],
    ])(
      'keeps the current value of %s when the model finds nothing',
      (_label, requested, stored, extracted) => {
        const isFixed = requested.origin === Origin.FIXED;
        const result = reconcile({
          requestedFields: [requested],
          snapshot: snapshot({
            extraFields: [{ name: requested.code, value: String(extracted) }],
          }),
          current: current({
            header: isFixed
              ? { fixed: { [requested.code]: stored }, custom: {} }
              : { fixed: {}, custom: { [requested.code]: stored } },
          }),
          answer: answer({ header: [{ code: requested.code, value: null }] }),
        });

        expect(result.writes.header).toEqual({ fixed: {}, custom: {} });
        expect(result.entries[0]).toMatchObject({ outcome: 'NOT_FOUND', isDiscrepant: false });
        expect(result.snapshot?.header).toEqual(snapshot().header);
      },
    );

    it('leaves an empty field empty', () => {
      const result = reconcile({
        requestedFields: [headerCustom('agencyCode')],
        snapshot: snapshot({ extraFields: [] }),
        current: current({ header: { fixed: {}, custom: {} } }),
        answer: answer(),
      });

      expect(result.writes.header).toEqual({ fixed: {}, custom: {} });
      expect(result.snapshot?.extraFields).toEqual([]);
    });
  });

  describe('line fields', () => {
    it('matches the answer per positionNumber and writes per position id', () => {
      const result = reconcile({
        requestedFields: [lineFixed('description')],
        answer: answer({
          lines: [
            { positionNumber: 1, fields: [{ code: 'description', value: 'Flight MAD-BCN' }] },
            { positionNumber: 2, fields: [{ code: 'description', value: 'Hotel' }] },
          ],
        }),
      });

      expect(result.writes.positions).toEqual([
        {
          positionId: 'pos-1',
          positionNumber: 1,
          fixed: { description: 'Flight MAD-BCN' },
          custom: {},
        },
      ]);
      expect(result.entries.map((entry) => [entry.positionId, entry.outcome])).toEqual([
        ['pos-1', 'REPLACED'],
        ['pos-2', 'EQUAL'],
      ]);
      expect(result.entries[0]).toMatchObject({
        positionNumber: 1,
        stepOneValue: 'Flight',
      });
    });

    it('protects the lines that were fine: a reviewer edit on one position survives', () => {
      const result = reconcile({
        requestedFields: [lineFixed('description')],
        current: current({
          positions: [
            {
              id: 'pos-1',
              positionNumber: 1,
              fixed: { description: 'Edited by hand' },
              custom: {},
            },
            { id: 'pos-2', positionNumber: 2, fixed: { description: 'Hotel' }, custom: {} },
          ],
        }),
        answer: answer({
          lines: [
            { positionNumber: 1, fields: [{ code: 'description', value: 'Flight MAD-BCN' }] },
            { positionNumber: 2, fields: [{ code: 'description', value: 'Hotel Barcelona' }] },
          ],
        }),
      });

      expect(result.entries.map((entry) => [entry.positionNumber, entry.outcome])).toEqual([
        [1, 'KEPT_HUMAN_CORRECTION'],
        [2, 'REPLACED'],
      ]);
      expect(result.writes.positions.map((write) => write.positionId)).toEqual(['pos-2']);
    });

    it('treats a line custom field as extracted empty: a gap step 2 filled is not discrepant', () => {
      const result = reconcile({
        requestedFields: [lineCustom('locator')],
        current: current({
          positions: [
            { id: 'pos-1', positionNumber: 1, fixed: {}, custom: {} },
            { id: 'pos-2', positionNumber: 2, fixed: {}, custom: {} },
          ],
        }),
        answer: answer({
          lines: [{ positionNumber: 2, fields: [{ code: 'locator', value: 'ABC123' }] }],
        }),
      });

      expect(result.writes.positions).toEqual([
        { positionId: 'pos-2', positionNumber: 2, fixed: {}, custom: { locator: 'ABC123' } },
      ]);
      expect(result.entries.map((entry) => [entry.positionNumber, entry.outcome])).toEqual([
        [1, 'NOT_FOUND'],
        [2, 'REPLACED'],
      ]);
      expect(result.entries[1]).toMatchObject({
        stepOneValue: null,
        isDiscrepant: false,
      });
    });

    it('keeps a value already stored in a line custom field: step 1 never extracted it', () => {
      const result = reconcile({
        requestedFields: [lineCustom('locator')],
        answer: answer({
          lines: [{ positionNumber: 2, fields: [{ code: 'locator', value: 'ABC123' }] }],
        }),
      });

      expect(result.entries[1]).toMatchObject({
        positionNumber: 2,
        outcome: 'KEPT_HUMAN_CORRECTION',
      });
      expect(result.writes.positions).toEqual([]);
    });

    it('drops an answer for a position the invoice does not have and lists it', () => {
      const result = reconcile({
        requestedFields: [lineCustom('locator')],
        answer: answer({
          lines: [{ positionNumber: 7, fields: [{ code: 'locator', value: 'ZZZ' }] }],
        }),
      });

      expect(result.droppedLines).toEqual([{ positionNumber: 7, code: 'locator', value: 'ZZZ' }]);
      expect(result.writes.positions).toEqual([]);
      expect(result.entries.every((entry) => entry.positionNumber !== 7)).toBe(true);
    });

    it('never creates a position: an invoice with none produces no line entry', () => {
      const result = reconcile({
        requestedFields: [lineFixed('description')],
        current: current({ positions: [] }),
        snapshot: snapshot({ positions: [] }),
        answer: answer({
          lines: [{ positionNumber: 1, fields: [{ code: 'description', value: 'x' }] }],
        }),
      });

      expect(result.entries).toEqual([]);
      expect(result.writes.positions).toEqual([]);
      expect(result.droppedLines).toEqual([{ positionNumber: 1, code: 'description', value: 'x' }]);
    });

    it('ignores the answer fields nobody requested', () => {
      const result = reconcile({
        requestedFields: [lineFixed('description')],
        answer: answer({
          lines: [{ positionNumber: 9, fields: [{ code: 'unrequested', value: 'x' }] }],
        }),
      });

      expect(result.droppedLines).toEqual([]);
    });
  });

  describe('snapshot', () => {
    it('takes a replaced fixed value  and leaves the others alone', () => {
      const original = snapshot();
      const result = reconcile({
        requestedFields: [headerFixed('invoiceDate'), lineFixed('description')],
        snapshot: original,
        answer: answer({
          header: [{ code: 'invoiceDate', value: '2026-10-02' }],
          lines: [
            { positionNumber: 1, fields: [{ code: 'description', value: 'Flight MAD-BCN' }] },
          ],
        }),
      });

      expect(result.snapshot?.header).toMatchObject({
        invoiceDate: '2026-10-02',
        supplierInvoiceNumber: 'F-1',
      });
      expect(result.snapshot?.positions[0]).toMatchObject({
        position: { description: 'Flight MAD-BCN', quantity: 1 },
      });
      expect(result.snapshot?.positions[1]).toEqual(original.positions[1]);
    });

    it('does not mutate the snapshot it receives', () => {
      const original = snapshot();
      const before = structuredClone(original);

      reconcile({ snapshot: original, answer: headerAnswer('invoiceDate', '2026-10-02') });

      expect(original).toEqual(before);
    });

    it('updates the entry of a header custom field ', () => {
      const result = reconcile({
        requestedFields: [headerCustom('agencyCode')],
        answer: headerAnswer('agencyCode', 'BCN02'),
      });

      expect(result.snapshot?.extraFields).toEqual([{ name: 'agencyCode', value: 'BCN02' }]);
    });

    it('adds an entry for a header custom field step 1 did not read', () => {
      const result = reconcile({
        requestedFields: [headerCustom('agencyCode')],
        snapshot: snapshot({ extraFields: [] }),
        current: current({ header: { fixed: {}, custom: {} } }),
        answer: headerAnswer('agencyCode', 'BCN02'),
      });

      expect(result.snapshot?.extraFields).toEqual([{ name: 'agencyCode', value: 'BCN02' }]);
    });

    it('creates extraFields on a snapshot written before it existed, only when it adds an entry', () => {
      const { extraFields: _omitted, ...legacy } = snapshot();
      const added = reconcile({
        requestedFields: [headerCustom('agencyCode')],
        snapshot: legacy,
        current: current({ header: { fixed: {}, custom: {} } }),
        answer: headerAnswer('agencyCode', 'BCN02'),
      });
      const untouched = reconcile({ snapshot: legacy, answer: answer() });

      expect(added.snapshot?.extraFields).toEqual([{ name: 'agencyCode', value: 'BCN02' }]);
      expect(untouched.snapshot).not.toHaveProperty('extraFields');
    });

    it('does not touch the snapshot for a line custom value: it never held one', () => {
      const original = snapshot();
      const result = reconcile({
        requestedFields: [lineCustom('locator')],
        current: current({
          positions: [{ id: 'pos-1', positionNumber: 1, fixed: {}, custom: {} }],
        }),
        answer: answer({
          lines: [{ positionNumber: 1, fields: [{ code: 'locator', value: 'ABC123' }] }],
        }),
      });

      expect(result.snapshot).toEqual(original);
    });

    it('is null when the invoice has no snapshot, and the values are still compared as extracted empty', () => {
      const result = reconcile({
        snapshot: null,
        current: current({ header: { fixed: { invoiceDate: null }, custom: {} } }),
        answer: headerAnswer('invoiceDate', '2026-10-02'),
      });

      expect(result.snapshot).toBeNull();
      expect(result.entries[0]).toMatchObject({ outcome: 'REPLACED', stepOneValue: null });
    });
  });

  it('writes nothing and traces every requested field when the answer is empty', () => {
    const result = reconcile({
      requestedFields: [
        headerFixed('invoiceDate'),
        headerCustom('agencyCode'),
        lineFixed('description'),
        lineCustom('locator'),
      ],
      answer: answer(),
    });

    expect(result.writes).toEqual({
      header: { fixed: {}, custom: {} },
      positions: [],
      taxBreakdowns: [],
    });
    expect(result.entries.map((entry) => entry.outcome)).toEqual([
      'NOT_FOUND',
      'NOT_FOUND',
      'NOT_FOUND',
      'NOT_FOUND',
      'NOT_FOUND',
      'NOT_FOUND',
    ]);
    // One header entry per header field and one entry per position per line field.
    expect(result.entries).toHaveLength(2 + 2 * 2);
  });

  it('carries every field of the trace on each entry', () => {
    const [entry] = reconcile({ answer: headerAnswer('invoiceDate', '2026-10-02') }).entries;

    expect(Object.keys(entry!).sort()).toEqual(
      [
        'code',
        'discardedValues',
        'isDiscrepant',
        'origin',
        'outcome',
        'positionId',
        'positionNumber',
        'scope',
        'stepOneValue',
        'stepTwoValue',
      ].sort(),
    );
  });
  describe('fixed text fields with a column limit', () => {
    // Step 1 stores an alpha-2 country only and the columns are char(2), char(3) and varchar(n):
    // an answer the column cannot hold would fail the whole header update on every retry.
    const withStored = (code: string, stored: string) => ({
      requestedFields: [headerFixed(code)],
      snapshot: snapshot({
        header: { [code]: stored },
      }),
      current: current({ header: { fixed: { [code]: stored }, custom: {} } }),
    });

    it('normalizes an alpha-2 country like step 1 and writes it', () => {
      const result = reconcile({
        ...withStored('supplierCountryCode', 'FR'),
        answer: headerAnswer('supplierCountryCode', ' es '),
      });

      expect(result.writes.header.fixed).toEqual({ supplierCountryCode: 'ES' });
      expect(result.entries[0]).toMatchObject({ outcome: 'REPLACED', stepTwoValue: 'ES' });
    });

    it('does not write a country name step 1 would not map, and traces the raw text', () => {
      const result = reconcile({
        ...withStored('supplierCountryCode', 'FR'),
        answer: headerAnswer('supplierCountryCode', 'Spain'),
      });

      expect(result.writes.header.fixed).toEqual({});
      expect(result.entries[0]).toMatchObject({ outcome: 'NOT_FOUND', stepTwoValue: 'Spain' });
    });

    it.each([
      ['a currency that is not three letters', 'EURO'],
      ['a currency symbol', '€'],
    ])('does not write %s', (_label, value) => {
      const result = reconcile({
        ...withStored('currencyCode', 'USD'),
        answer: headerAnswer('currencyCode', value),
      });

      expect(result.writes.header.fixed).toEqual({});
      expect(result.entries[0]).toMatchObject({ outcome: 'NOT_FOUND', stepTwoValue: value });
    });

    it('writes a three-letter currency in upper case', () => {
      const result = reconcile({
        ...withStored('currencyCode', 'USD'),
        answer: headerAnswer('currencyCode', 'eur'),
      });

      expect(result.writes.header.fixed).toEqual({ currencyCode: 'EUR' });
    });

    it('does not write a text longer than its column, and traces the raw text', () => {
      const tooLong = 'x'.repeat(129);
      const result = reconcile({
        ...withStored('supplierCity', 'Madrid'),
        answer: headerAnswer('supplierCity', tooLong),
      });

      expect(result.writes.header.fixed).toEqual({});
      expect(result.entries[0]).toMatchObject({ outcome: 'NOT_FOUND', stepTwoValue: tooLong });
    });

    it('writes a text that fits its column exactly', () => {
      const fits = 'x'.repeat(128);
      const result = reconcile({
        ...withStored('supplierCity', 'Madrid'),
        answer: headerAnswer('supplierCity', fits),
      });

      expect(result.writes.header.fixed).toEqual({ supplierCity: fits });
    });

    it('applies the limit of a line description too', () => {
      const result = reconcile({
        requestedFields: [lineFixed('description')],
        answer: answer({
          lines: [{ positionNumber: 1, fields: [{ code: 'description', value: 'x'.repeat(511) }] }],
        }),
      });

      expect(result.writes.positions).toEqual([]);
      expect(result.entries[0]).toMatchObject({ outcome: 'NOT_FOUND' });
    });
  });

  describe('ENCRYPTED custom fields', () => {
    const request = () =>
      reconcile({
        requestedFields: [headerCustom('secret')],
        snapshot: snapshot({
          extraFields: [{ name: 'secret', value: 'plain-1' }],
        }),
        current: current({ header: { fixed: {}, custom: { secret: 'plain-1' } } }),
        answer: headerAnswer('secret', 'plain-2'),
      });

    it('never writes the answer', () => {
      expect(request().writes.header.custom).toEqual({});
    });

    it('records no plaintext in the trace: neither the step 1 value nor the raw answer', () => {
      expect(request().entries[0]).toMatchObject({
        code: 'secret',
        stepOneValue: null,
        stepTwoValue: null,
        outcome: 'NOT_FOUND',
        isDiscrepant: false,
      });
    });

    it('drops the answer for an unknown position without its plaintext', () => {
      const result = reconcile({
        requestedFields: [lineCustom('secret'), lineCustom('locator')],
        answer: answer({
          lines: [
            {
              positionNumber: 7,
              fields: [
                { code: 'secret', value: 'plain-7' },
                { code: 'locator', value: 'ABC' },
              ],
            },
          ],
        }),
      });

      expect(result.droppedLines).toEqual([
        { positionNumber: 7, code: 'secret', value: null },
        { positionNumber: 7, code: 'locator', value: 'ABC' },
      ]);
    });
  });

  describe('values of the doubt review', () => {
    const reviewCurrent = () =>
      current({
        header: { fixed: { subtotal: 300, totalAmount: 290 }, custom: {} },
        positions: [{ id: 'pos-1', positionNumber: 1, fixed: { positionTotal: 300 }, custom: {} }],
      });
    const reviewSnapshot = () =>
      snapshot({
        header: { subtotal: 300, totalAmount: 290 },
        positions: [{ position: { positionNumber: 1, positionTotal: 300 } }],
      });
    const reviewFields = (overrides: Partial<BusinessPartnerPortalExtractionStepTwoAnswer> = {}) =>
      answer({ header: [{ code: 'subtotal', value: '261' }], ...overrides });
    const reconcileReview = (
      review: BusinessPartnerPortalExtractionStepTwoAnswer | null,
      overrides: Partial<
        Parameters<typeof businessPartnerPortalReconcileExtractionStepTwo>[0]
      > = {},
    ) =>
      reconcile({
        requestedFields: [],
        current: reviewCurrent(),
        snapshot: reviewSnapshot(),
        review: review ? { ...review, taxBreakdowns: [] } : null,
        ...overrides,
      });

    it('REPLACES a header value through the same rules and puts it in the snapshot', () => {
      const result = reconcileReview(reviewFields());

      expect(result.writes.header.fixed).toEqual({ subtotal: 261 });
      expect(result.snapshot?.header.subtotal).toBe(261);
      expect(result.entries).toEqual([
        expect.objectContaining({
          scope: Scope.HEADER,
          origin: Origin.FIXED,
          code: 'subtotal',
          stepOneValue: 300,
          stepTwoValue: 261,
          outcome: 'REPLACED',
          isDiscrepant: true,
        }),
      ]);
    });

    it('KEEPS a human correction of a value the review wants to replace', () => {
      const result = reconcileReview(reviewFields(), {
        current: current({
          header: { fixed: { subtotal: 280, totalAmount: 290 }, custom: {} },
          positions: [],
        }),
      });

      expect(result.entries[0]?.outcome).toBe('KEPT_HUMAN_CORRECTION');
      expect(result.writes.header.fixed).toEqual({});
    });

    it('applies a line value to the stored position of that number', () => {
      const result = reconcileReview(
        answer({
          lines: [{ positionNumber: 1, fields: [{ code: 'positionTotal', value: '261' }] }],
        }),
      );

      expect(result.writes.positions).toEqual([
        { positionId: 'pos-1', positionNumber: 1, fixed: { positionTotal: 261 }, custom: {} },
      ]);
      expect(result.snapshot?.positions[0]?.position.positionTotal).toBe(261);
    });

    it('never creates a position: the value for a missing one is only listed', () => {
      const result = reconcileReview(
        answer({ lines: [{ positionNumber: 9, fields: [{ code: 'positionTotal', value: '5' }] }] }),
      );

      expect(result.writes.positions).toEqual([]);
      expect(result.droppedLines).toEqual([
        { positionNumber: 9, code: 'positionTotal', value: '5' },
      ]);
    });

    it('ignores a code that is not a fixed field of the invoice', () => {
      const result = reconcileReview(answer({ header: [{ code: 'invented', value: '1' }] }));

      expect(result.entries).toEqual([]);
      expect(result.writes.header.fixed).toEqual({});
    });

    it('lets the profile answer win when both name the same field', () => {
      const result = reconcileReview(reviewFields(), {
        requestedFields: [headerFixed('subtotal')],
        answer: answer({ header: [{ code: 'subtotal', value: '250' }] }),
      });

      expect(result.entries).toHaveLength(1);
      expect(result.writes.header.fixed).toEqual({ subtotal: 250 });
    });

    it('applies the review value when the profile asked the header field but answered null', () => {
      const result = reconcileReview(reviewFields(), {
        requestedFields: [headerFixed('subtotal')],
        answer: answer({ header: [{ code: 'subtotal', value: null }] }),
      });

      expect(result.entries).toHaveLength(1);
      expect(result.entries[0]).toMatchObject({ code: 'subtotal', outcome: 'REPLACED' });
      expect(result.writes.header.fixed).toEqual({ subtotal: 261 });
    });

    it('applies the review value when the profile asked the header field but gave no entry for it', () => {
      const result = reconcileReview(reviewFields(), {
        requestedFields: [headerFixed('subtotal')],
        answer: answer({ header: [] }),
      });

      expect(result.entries).toHaveLength(1);
      expect(result.writes.header.fixed).toEqual({ subtotal: 261 });
    });

    it('applies the review value to a line the profile asked but answered null', () => {
      const result = reconcileReview(
        answer({
          lines: [{ positionNumber: 1, fields: [{ code: 'positionTotal', value: '261' }] }],
        }),
        {
          requestedFields: [lineFixed('positionTotal')],
          answer: answer({
            lines: [{ positionNumber: 1, fields: [{ code: 'positionTotal', value: null }] }],
          }),
        },
      );

      expect(result.writes.positions).toEqual([
        { positionId: 'pos-1', positionNumber: 1, fixed: { positionTotal: 261 }, custom: {} },
      ]);
    });

    it('changes nothing without a review', () => {
      const result = reconcileReview(null);

      expect(result.entries).toEqual([]);
      expect(result.writes.header.fixed).toEqual({});
    });
  });
  describe('tax breakdown rows of the doubt review', () => {
    const breakdownCurrent = () =>
      current({
        taxBreakdowns: [
          {
            id: 'brk-1',
            breakdownNumber: 1,
            fixed: { percentage: '21.00', base: '200.00', amount: '35.67' },
          },
          {
            id: 'brk-2',
            breakdownNumber: 2,
            fixed: { percentage: '0.00', base: '30.00', amount: '0.00' },
          },
        ],
      });
    const breakdownSnapshot = () =>
      snapshot({
        taxBreakdowns: [
          { percentage: 21, base: 200, amount: 35.67 },
          { percentage: 0, base: 30, amount: 0 },
        ],
      });
    const reviewOf = (
      taxBreakdowns: {
        breakdownNumber: number;
        fields: { code: string; value: string | null }[];
      }[],
    ) => ({ ...answer(), taxBreakdowns });
    const reconcileBreakdowns = (
      taxBreakdowns: {
        breakdownNumber: number;
        fields: { code: string; value: string | null }[];
      }[],
      overrides: Partial<
        Parameters<typeof businessPartnerPortalReconcileExtractionStepTwo>[0]
      > = {},
    ) =>
      reconcile({
        requestedFields: [],
        current: breakdownCurrent(),
        snapshot: breakdownSnapshot(),
        review: reviewOf(taxBreakdowns),
        ...overrides,
      });

    it('REPLACES a field of an existing row when it still equals what step 1 read, in the writes and the snapshot', () => {
      const result = reconcileBreakdowns([
        { breakdownNumber: 1, fields: [{ code: 'base', value: '169.87' }] },
      ]);

      expect(result.writes.taxBreakdowns).toEqual([
        { breakdownId: 'brk-1', breakdownNumber: 1, fixed: { base: 169.87 } },
      ]);
      expect(result.snapshot?.taxBreakdowns?.[0]).toEqual({
        percentage: 21,
        base: 169.87,
        amount: 35.67,
      });
      expect(result.breakdownEntries).toEqual([
        {
          breakdownId: 'brk-1',
          breakdownNumber: 1,
          code: 'base',
          stepOneValue: 200,
          stepTwoValue: 169.87,
          outcome: 'REPLACED',
          isDiscrepant: true,
        },
      ]);
    });

    it('KEEPS a human correction: the stored value no longer equals what step 1 read', () => {
      const result = reconcileBreakdowns(
        [{ breakdownNumber: 1, fields: [{ code: 'base', value: '169.87' }] }],
        {
          current: current({
            taxBreakdowns: [
              {
                id: 'brk-1',
                breakdownNumber: 1,
                fixed: { percentage: '21.00', base: '180.00', amount: '35.67' },
              },
            ],
          }),
        },
      );

      expect(result.breakdownEntries[0]?.outcome).toBe('KEPT_HUMAN_CORRECTION');
      expect(result.writes.taxBreakdowns).toEqual([]);
      expect(result.snapshot?.taxBreakdowns?.[0]?.base).toBe(200);
    });

    it('is EQUAL, writing nothing, when the row already holds the value', () => {
      const result = reconcileBreakdowns([
        { breakdownNumber: 1, fields: [{ code: 'amount', value: '35.67' }] },
      ]);

      expect(result.breakdownEntries[0]?.outcome).toBe('EQUAL');
      expect(result.writes.taxBreakdowns).toEqual([]);
    });

    it('does not write an answer that is not a number: NOT_FOUND', () => {
      const result = reconcileBreakdowns([
        { breakdownNumber: 1, fields: [{ code: 'base', value: 'about 170' }] },
      ]);

      expect(result.breakdownEntries[0]?.outcome).toBe('NOT_FOUND');
      expect(result.writes.taxBreakdowns).toEqual([]);
    });

    it('never creates a row: an answer for a row that does not exist is only listed', () => {
      const result = reconcileBreakdowns([
        { breakdownNumber: 9, fields: [{ code: 'base', value: '5' }] },
      ]);

      expect(result.writes.taxBreakdowns).toEqual([]);
      expect(result.breakdownEntries).toEqual([]);
      expect(result.droppedTaxBreakdowns).toEqual([
        { breakdownNumber: 9, code: 'base', value: '5' },
      ]);
    });

    it('ignores a code that is not percentage, base or amount', () => {
      const result = reconcileBreakdowns([
        { breakdownNumber: 1, fields: [{ code: 'label', value: 'x' }] },
      ]);

      expect(result.breakdownEntries).toEqual([]);
      expect(result.droppedTaxBreakdowns).toEqual([]);
    });

    it('does not touch the stored rows or the snapshot without a review', () => {
      const result = reconcile({ requestedFields: [], current: breakdownCurrent(), review: null });

      expect(result.writes.taxBreakdowns).toEqual([]);
      expect(result.breakdownEntries).toEqual([]);
    });
  });
});
