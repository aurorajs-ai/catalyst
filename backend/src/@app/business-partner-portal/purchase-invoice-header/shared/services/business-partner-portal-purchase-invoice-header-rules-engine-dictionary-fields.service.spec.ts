import {
  BusinessPartnerPortalExtractionFieldOriginEnum as Origin,
  BusinessPartnerPortalExtractionFieldScopeEnum as Scope,
} from '@api/graphql.js';
import { automationRulesEngineEquals } from '@app/automation/shared/index.js';
import { BusinessPartnerPortalGetPurchaseInvoicePositionsService } from '@app/business-partner-portal/purchase-invoice-position/application/get/business-partner-portal-get-purchase-invoice-positions.service.js';
import type { RepositoryOptions } from '@aurorajs.dev/core-back';
import {
  TOOLS_CUSTOM_FIELD_DEFINITION_READER,
  TOOLS_CUSTOM_FIELD_VALUE_STORE,
} from '@bridges/tools/custom-field/index.js';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService } from './business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.js';
import {
  BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineFieldsService,
  type BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineItem as Item,
} from './business-partner-portal-purchase-invoice-header-rules-engine-fields.service.js';
import type { BusinessPartnerPortalPurchaseInvoiceStepTwoDiscrepancy } from './business-partner-portal-purchase-invoice-header-step-two-discrepancy.types.js';

describe('BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService', () => {
  const INVOICE_ID = 'invoice-1';
  const HEADER = 'BusinessPartnerPortalPurchaseInvoiceHeader';
  const POSITION = 'BusinessPartnerPortalPurchaseInvoicePosition';
  const options = { transaction: { tag: 'savepoint' } } as unknown as RepositoryOptions;

  const definitionReader = { listActiveOptions: vi.fn() };
  const valueStore = { readByKey: vi.fn() };
  const positionsService = { main: vi.fn() };
  const fieldsService = { persisted: vi.fn() };
  let service: BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService;

  const definition = (overrides: Record<string, unknown>) => ({
    id: 'def-1',
    key: 'locator',
    type: 'TEXT',
    scale: null,
    required: false,
    searchable: false,
    filterable: false,
    labelI18n: { en: 'Locator', es: 'Localizador' },
    ...overrides,
  });
  const item = (): Item => ({
    id: INVOICE_ID,
    stateId: 'state-extracted',
    businessPartnerId: null,
    legalEntityId: 'legal-entity-1',
  });
  const entry = (
    overrides: Partial<BusinessPartnerPortalPurchaseInvoiceStepTwoDiscrepancy>,
  ): BusinessPartnerPortalPurchaseInvoiceStepTwoDiscrepancy => ({
    scope: Scope.HEADER,
    origin: Origin.FIXED,
    code: 'supplierInvoiceNumber',
    positionId: null,
    ...overrides,
  });

  const fieldsOf = (header: unknown[] = [], line: unknown[] = []) =>
    service.fields({ header, line } as Parameters<typeof service.fields>[0]);
  const find = (header: unknown[], line: unknown[], code: string) => {
    const found = fieldsOf(header, line).find((f) => f.code === code);
    if (!found) throw new Error(`field ${code} is not declared`);
    return found;
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    definitionReader.listActiveOptions.mockResolvedValue([]);
    valueStore.readByKey.mockResolvedValue({});
    positionsService.main.mockResolvedValue([]);
    fieldsService.persisted.mockResolvedValue({ id: INVOICE_ID, stepTwoDiscrepancies: [] });

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService,
        { provide: TOOLS_CUSTOM_FIELD_DEFINITION_READER, useValue: definitionReader },
        { provide: TOOLS_CUSTOM_FIELD_VALUE_STORE, useValue: valueStore },
        {
          provide: BusinessPartnerPortalGetPurchaseInvoicePositionsService,
          useValue: positionsService,
        },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineFieldsService,
          useValue: fieldsService,
        },
      ],
    }).compile();

    service = moduleRef.get(
      BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService,
    );
  });

  describe('the declared vocabulary', () => {
    it('declares CF_<key>, LINE_CF_<key> and 23 discrepancy fields for 21 FIXED rows, one header and one line definition', () => {
      const fields = fieldsOf(
        [definition({ id: 'h', key: 'agencyCode' })],
        [definition({ id: 'l', key: 'locator', type: 'SELECT' })],
      );
      const byCode = new Map(fields.map((f) => [f.code, f]));
      const discrepancies = fields.filter((f) => f.code.startsWith('DISCREPANCY_'));

      expect(byCode.get('CF_agencyCode')).toMatchObject({ valueType: 'TEXT' });
      expect(byCode.get('CF_agencyCode')?.isLine).toBeFalsy();
      expect(byCode.get('LINE_CF_locator')).toMatchObject({ valueType: 'OPTIONS', isLine: true });
      expect(discrepancies).toHaveLength(23);
      expect(discrepancies.every((f) => f.valueType === 'BOOLEAN')).toBe(true);
      expect(new Set(fields.map((f) => f.code)).size).toBe(fields.length);
      expect(byCode.has('DISCREPANCY_SUPPLIER_INVOICE_NUMBER')).toBe(true);
      expect(byCode.has('DISCREPANCY_ORIGINAL_SUPPLIER_INVOICE_NUMBER')).toBe(true);
      expect(byCode.has('DISCREPANCY_CF_agencyCode')).toBe(true);
    });

    it('declares a LINE discrepancy field as a line field and a HEADER one as a scalar', () => {
      const fields = fieldsOf(
        [definition({ key: 'agencyCode' })],
        [definition({ id: 'l', key: 'locator' })],
      );
      const isLine = (code: string) => fields.find((f) => f.code === code)?.isLine;

      expect(isLine('DISCREPANCY_LINE_QUANTITY')).toBe(true);
      expect(isLine('DISCREPANCY_LINE_CF_locator')).toBe(true);
      expect(isLine('DISCREPANCY_SUPPLIER_INVOICE_NUMBER')).toBeFalsy();
      expect(isLine('DISCREPANCY_CF_agencyCode')).toBeFalsy();
      expect(isLine('LINE_CF_locator')).toBe(true);
    });

    it('declares every discrepancy field, header and line, as BOOLEAN without options', () => {
      const discrepancies = fieldsOf(
        [definition({ key: 'agencyCode' })],
        [definition({ id: 'l', key: 'locator' })],
      ).filter((f) => f.code.startsWith('DISCREPANCY_'));

      expect(discrepancies.length).toBeGreaterThan(0);
      for (const field of discrepancies) {
        expect(field.valueType).toBe('BOOLEAN');
        expect(field.options).toBeUndefined();
      }
    });

    it('orders the fields: header values, line values, then discrepancies', () => {
      const codes = fieldsOf([definition({ key: 'a' })], [definition({ id: 'l', key: 'b' })]).map(
        (f) => f.code,
      );

      expect(codes.indexOf('CF_a')).toBeLessThan(codes.indexOf('LINE_CF_b'));
      expect(codes.indexOf('LINE_CF_b')).toBeLessThan(
        codes.indexOf('DISCREPANCY_SUPPLIER_INVOICE_NUMBER'),
      );
    });

    it('declares the 21 FIXED discrepancies and nothing else without definitions', () => {
      const codes = fieldsOf().map((f) => f.code);

      expect(codes).toHaveLength(21);
      expect(codes.every((code) => code.startsWith('DISCREPANCY_'))).toBe(true);
    });

    it('never names a field after a definition id', () => {
      const codes = fieldsOf(
        [definition({ id: 'id-header', key: 'agencyCode' })],
        [definition({ id: 'id-line', key: 'locator' })],
      ).map((f) => f.code);

      expect(codes.some((code) => code.includes('id-header') || code.includes('id-line'))).toBe(
        false,
      );
    });

    it('keeps keys that differ only in case as distinct fields', () => {
      const codes = fieldsOf(
        [],
        [definition({ id: 'a', key: 'Locator' }), definition({ id: 'b', key: 'locator' })],
      ).map((f) => f.code);

      expect(codes).toEqual(expect.arrayContaining(['LINE_CF_Locator', 'LINE_CF_locator']));
      expect(codes).toEqual(
        expect.arrayContaining(['DISCREPANCY_LINE_CF_Locator', 'DISCREPANCY_LINE_CF_locator']),
      );
    });

    it.each([
      ['TEXT', 'TEXT'],
      ['DATE', 'TEXT'],
      ['BOOLEAN', 'BOOLEAN'],
      ['NUMBER', 'NUMBER'],
      ['SELECT', 'OPTIONS'],
    ])('maps a %s definition to a %s value field, header and line', (type, valueType) => {
      const fields = fieldsOf(
        [definition({ id: 'h', key: 'k', type })],
        [definition({ id: 'l', key: 'k', type })],
      );

      expect(fields.find((f) => f.code === 'CF_k')?.valueType).toBe(valueType);
      expect(fields.find((f) => f.code === 'LINE_CF_k')?.valueType).toBe(valueType);
      expect(fields.find((f) => f.code === 'LINE_CF_k')?.isLine).toBe(true);
    });

    it('declares a BOOLEAN custom field, header and line, without options and keeps DATE as TEXT', () => {
      const fields = fieldsOf(
        [
          definition({ id: 'h', key: 'flag', type: 'BOOLEAN' }),
          definition({ id: 'd', key: 'day', type: 'DATE' }),
        ],
        [
          definition({ id: 'l', key: 'flag', type: 'BOOLEAN' }),
          definition({ id: 'e', key: 'day', type: 'DATE' }),
        ],
      );
      const byCode = new Map(fields.map((f) => [f.code, f]));

      expect(byCode.get('CF_flag')?.valueType).toBe('BOOLEAN');
      expect(byCode.get('CF_flag')?.options).toBeUndefined();
      expect(byCode.get('LINE_CF_flag')?.valueType).toBe('BOOLEAN');
      expect(byCode.get('LINE_CF_flag')?.options).toBeUndefined();
      expect(byCode.get('CF_day')?.valueType).toBe('TEXT');
      expect(byCode.get('LINE_CF_day')?.valueType).toBe('TEXT');
    });

    it.each(['MULTISELECT', 'ENCRYPTED'])(
      'registers no value field for a %s definition but keeps its discrepancy fields',
      (type) => {
        const codes = fieldsOf(
          [definition({ id: 'h', key: 'k', type })],
          [definition({ id: 'l', key: 'k', type })],
        ).map((f) => f.code);

        expect(codes).not.toContain('CF_k');
        expect(codes).not.toContain('LINE_CF_k');
        expect(codes).toEqual(
          expect.arrayContaining(['DISCREPANCY_CF_k', 'DISCREPANCY_LINE_CF_k']),
        );
      },
    );
  });

  describe('labels', () => {
    it('labels a custom value by its English text, else the first available, else the key', () => {
      const fields = fieldsOf([
        definition({ id: 'a', key: 'locator' }),
        definition({ id: 'b', key: 'zone', labelI18n: { es: 'Zona' } }),
        definition({ id: 'c', key: 'po number', labelI18n: null }),
      ]);

      expect(fields.filter((f) => f.code.startsWith('CF_')).map((f) => f.label)).toEqual([
        'Locator',
        'Zona',
        'po number',
      ]);
    });

    it('appends " (line)" to a line custom value', () => {
      expect(find([], [definition({ key: 'locator' })], 'LINE_CF_locator').label).toBe(
        'Locator (line)',
      );
    });

    it('labels a discrepancy "Discrepancy: <label>" for the header and "Discrepancy (line): <label>" for a line field', () => {
      const fields = fieldsOf(
        [definition({ id: 'h', key: 'agencyCode', labelI18n: { en: 'Agency' } })],
        [definition({ id: 'l', key: 'locator' })],
      );
      const label = (code: string) => fields.find((f) => f.code === code)?.label;

      expect(label('DISCREPANCY_SUPPLIER_INVOICE_NUMBER')).toBe(
        'Discrepancy: supplierInvoiceNumber',
      );
      expect(label('DISCREPANCY_LINE_QUANTITY')).toBe('Discrepancy (line): quantity');
      expect(label('DISCREPANCY_CF_agencyCode')).toBe('Discrepancy: Agency');
      expect(label('DISCREPANCY_LINE_CF_locator')).toBe('Discrepancy (line): Locator');
    });
  });

  describe('header custom value resolvers', () => {
    it('resolves the value by key through the value store, on the item id and the run options', async () => {
      valueStore.readByKey.mockResolvedValue({ locator: 'L-77', other: 'x' });

      const resolved = await find([definition({ key: 'locator' })], [], 'CF_locator').resolve(
        item(),
        options,
      );

      expect(resolved).toBe('L-77');
      expect(valueStore.readByKey).toHaveBeenCalledWith(HEADER, INVOICE_ID, options);
    });

    it('resolves null when the invoice has no value for the key', async () => {
      expect(
        await find([definition({ key: 'locator' })], [], 'CF_locator').resolve(item(), options),
      ).toBeNull();
    });

    it('resolves a NUMBER as a number', async () => {
      valueStore.readByKey.mockResolvedValue({ weight: '12.50' });

      expect(
        await find([definition({ key: 'weight', type: 'NUMBER' })], [], 'CF_weight').resolve(
          item(),
          options,
        ),
      ).toBe(12.5);
    });

    describe('SELECT', () => {
      const optionRows = [
        { id: 'o-1', code: 'NORTH', labelI18n: { en: 'North region' } },
        { id: 'o-2', code: 'SOUTH', labelI18n: { en: 'South region' } },
        { id: 'o-3', code: 'EAST', labelI18n: null },
      ];
      const zone = () =>
        find([definition({ id: 'def-zone', key: 'zone', type: 'SELECT' })], [], 'CF_zone');

      beforeEach(() => definitionReader.listActiveOptions.mockResolvedValue(optionRows));

      it('offers the active options as code and label, filtered by codes, search and limit', async () => {
        const resolver = zone().options!;

        expect(await resolver({ limit: 50 })).toEqual([
          { code: 'NORTH', label: 'North region' },
          { code: 'SOUTH', label: 'South region' },
          { code: 'EAST', label: 'EAST' },
        ]);
        expect(definitionReader.listActiveOptions).toHaveBeenCalledWith('def-zone');
        expect(await resolver({ codes: ['SOUTH'], limit: 50 })).toEqual([
          { code: 'SOUTH', label: 'South region' },
        ]);
        expect(await resolver({ search: 'north', limit: 50 })).toEqual([
          { code: 'NORTH', label: 'North region' },
        ]);
        expect(await resolver({ limit: 1 })).toHaveLength(1);
      });

      it('resolves the stored option id to its code', async () => {
        valueStore.readByKey.mockResolvedValue({ zone: 'o-2' });

        expect(await zone().resolve(item(), options)).toBe('SOUTH');
        expect(definitionReader.listActiveOptions).toHaveBeenCalledWith('def-zone', options);
      });

      it('resolves null when the stored option is no longer active', async () => {
        valueStore.readByKey.mockResolvedValue({ zone: 'o-gone' });

        expect(await zone().resolve(item(), options)).toBeNull();
      });

      it('resolves null, without reading options, when there is no value', async () => {
        expect(await zone().resolve(item(), options)).toBeNull();
        expect(definitionReader.listActiveOptions).not.toHaveBeenCalledWith('def-zone', options);
      });
    });
  });

  describe('line custom value resolvers', () => {
    const locator = () =>
      find([], [definition({ id: 'def-l', key: 'locator' })], 'LINE_CF_locator');
    const positions = [
      { id: 'p1', positionNumber: 1 },
      { id: 'p2', positionNumber: 2 },
      { id: 'p3', positionNumber: 3 },
    ];

    it('reads the positions of the invoice ordered by positionNumber with the run options', async () => {
      await locator().resolve(item(), options);

      expect(positionsService.main).toHaveBeenCalledWith(
        {
          where: { purchaseInvoiceHeaderId: { eq: INVOICE_ID } },
          order: [{ field: 'positionNumber', dir: 'asc' }],
        },
        undefined,
        { repositoryOptions: options },
      );
    });

    it('resolves one value per position in order, null for a position without value', async () => {
      positionsService.main.mockResolvedValue(positions);
      valueStore.readByKey.mockImplementation(async (_entityType: string, id: string) =>
        id === 'p1' ? { locator: 'A1' } : id === 'p3' ? { locator: 'B2' } : {},
      );

      expect(await locator().resolve(item(), options)).toEqual(['A1', null, 'B2']);
      expect(valueStore.readByKey).toHaveBeenCalledWith(POSITION, 'p1', options);
      expect(valueStore.readByKey).toHaveBeenCalledWith(POSITION, 'p3', options);
    });

    it('resolves an empty list for an invoice without positions', async () => {
      expect(await locator().resolve(item(), options)).toEqual([]);
    });

    it('resolves a NUMBER per position as numbers', async () => {
      positionsService.main.mockResolvedValue(positions.slice(0, 2));
      valueStore.readByKey.mockImplementation(async (_entityType: string, id: string) =>
        id === 'p1' ? { weight: '12.50' } : {},
      );

      expect(
        await find([], [definition({ key: 'weight', type: 'NUMBER' })], 'LINE_CF_weight').resolve(
          item(),
          options,
        ),
      ).toEqual([12.5, null]);
    });

    it('resolves a SELECT per position to the active option code, reading the options once', async () => {
      definitionReader.listActiveOptions.mockResolvedValue([
        { id: 'o-1', code: 'NORTH', labelI18n: null },
        { id: 'o-2', code: 'SOUTH', labelI18n: null },
      ]);
      positionsService.main.mockResolvedValue(positions);
      valueStore.readByKey.mockImplementation(async (_entityType: string, id: string) =>
        id === 'p1' ? { zone: 'o-2' } : id === 'p2' ? { zone: 'o-gone' } : {},
      );

      const resolved = await find(
        [],
        [definition({ id: 'def-zone', key: 'zone', type: 'SELECT' })],
        'LINE_CF_zone',
      ).resolve(item(), options);

      expect(resolved).toEqual(['SOUTH', null, null]);
      expect(definitionReader.listActiveOptions).toHaveBeenCalledTimes(1);
      expect(definitionReader.listActiveOptions).toHaveBeenCalledWith('def-zone', options);
    });
  });

  describe('discrepancy resolvers', () => {
    const positions = [
      { id: 'p1', positionNumber: 1 },
      { id: 'p2', positionNumber: 2 },
      { id: 'p3', positionNumber: 3 },
    ];
    const fields = () =>
      fieldsOf(
        [definition({ id: 'h', key: 'agencyCode' })],
        [definition({ id: 'l', key: 'locator' })],
      );
    const resolve = (
      code: string,
      stored: BusinessPartnerPortalPurchaseInvoiceStepTwoDiscrepancy[],
    ) => {
      fieldsService.persisted.mockResolvedValue({ id: INVOICE_ID, stepTwoDiscrepancies: stored });

      return fields()
        .find((f) => f.code === code)!
        .resolve(item(), options);
    };
    const line = (positionNumber: number, code = 'locator') =>
      entry({
        scope: Scope.LINE,
        origin: Origin.CUSTOM,
        code,
        positionId: `p${positionNumber}`,
      });

    beforeEach(() => positionsService.main.mockResolvedValue(positions));

    it('reads the persisted column through the options of the run, never the item nor a trace', async () => {
      await resolve('DISCREPANCY_SUPPLIER_INVOICE_NUMBER', [entry({})]);

      expect(fieldsService.persisted).toHaveBeenCalledWith(INVOICE_ID, options);
    });

    it('resolves a scalar discrepancy to a boolean from the entries of the column', async () => {
      const stored = [entry({})];

      expect(await resolve('DISCREPANCY_SUPPLIER_INVOICE_NUMBER', stored)).toBe(true);
      expect(await resolve('DISCREPANCY_SUPPLIER_TIN', stored)).toBe(false);
    });

    it('resolves a CUSTOM scalar discrepancy only from the CUSTOM entry', async () => {
      expect(
        await resolve('DISCREPANCY_CF_agencyCode', [
          entry({ origin: Origin.CUSTOM, code: 'agencyCode' }),
        ]),
      ).toBe(true);
      expect(await resolve('DISCREPANCY_CF_agencyCode', [entry({ code: 'agencyCode' })])).toBe(
        false,
      );
    });

    it('resolves false for a scalar and one false per position for a line when the column is empty', async () => {
      expect(await resolve('DISCREPANCY_SUPPLIER_INVOICE_NUMBER', [])).toBe(false);
      expect(await resolve('DISCREPANCY_LINE_CF_locator', [])).toEqual([false, false, false]);
      expect(await resolve('DISCREPANCY_LINE_QUANTITY', [])).toEqual([false, false, false]);
    });

    it('reads the positions ordered by positionNumber with the run options', async () => {
      await resolve('DISCREPANCY_LINE_CF_locator', []);

      expect(positionsService.main).toHaveBeenCalledWith(
        {
          where: { purchaseInvoiceHeaderId: { eq: INVOICE_ID } },
          order: [{ field: 'positionNumber', dir: 'asc' }],
        },
        undefined,
        { repositoryOptions: options },
      );
    });

    it('does not read the positions for a header discrepancy', async () => {
      await resolve('DISCREPANCY_SUPPLIER_INVOICE_NUMBER', [entry({})]);

      expect(positionsService.main).not.toHaveBeenCalled();
    });

    it('resolves a line discrepancy to one boolean per position, matched by position id', async () => {
      expect(await resolve('DISCREPANCY_LINE_CF_locator', [line(2)])).toEqual([false, true, false]);
    });

    it('resolves an empty list for a line discrepancy of an invoice without positions', async () => {
      positionsService.main.mockResolvedValue([]);

      expect(await resolve('DISCREPANCY_LINE_CF_locator', [line(1)])).toEqual([]);
    });

    it('resolves a FIXED line discrepancy from the FIXED line entries', async () => {
      const stored = [
        entry({ scope: Scope.LINE, code: 'quantity', positionId: 'p1' }),
        line(2, 'quantity'),
      ];

      expect(await resolve('DISCREPANCY_LINE_QUANTITY', stored)).toEqual([true, false, false]);
    });
  });

  describe('rules stored on the former TEXT and OPTIONS fields keep their result', () => {
    const holds = (fact: unknown, value: 'true' | 'false') =>
      automationRulesEngineEquals(fact, { value, values: null });

    it('keeps `CF_<key> EQUALS true` and `EQUALS false` for a stored boolean and for no value', async () => {
      const field = find([definition({ key: 'flag', type: 'BOOLEAN' })], [], 'CF_flag');

      valueStore.readByKey.mockResolvedValue({ flag: true });
      const stored = await field.resolve(item(), options);
      expect(holds(stored, 'true')).toBe(true);
      expect(holds(stored, 'false')).toBe(false);

      valueStore.readByKey.mockResolvedValue({ flag: false });
      const unset = await field.resolve(item(), options);
      expect(holds(unset, 'true')).toBe(false);
      expect(holds(unset, 'false')).toBe(true);

      valueStore.readByKey.mockResolvedValue({});
      const missing = await field.resolve(item(), options);
      expect(missing).toBeNull();
      expect(holds(missing, 'true')).toBe(false);
      expect(holds(missing, 'false')).toBe(false);
    });

    it('keeps `DISCREPANCY_<field> EQUALS true` and `EQUALS false` for a header discrepancy', async () => {
      const field = find([], [], 'DISCREPANCY_SUPPLIER_INVOICE_NUMBER');

      fieldsService.persisted.mockResolvedValue({ stepTwoDiscrepancies: [entry({})] });
      const discrepant = await field.resolve(item(), options);
      expect(holds(discrepant, 'true')).toBe(true);
      expect(holds(discrepant, 'false')).toBe(false);

      fieldsService.persisted.mockResolvedValue({ stepTwoDiscrepancies: [] });
      const agreeing = await field.resolve(item(), options);
      expect(holds(agreeing, 'true')).toBe(false);
      expect(holds(agreeing, 'false')).toBe(true);
    });
  });
});
