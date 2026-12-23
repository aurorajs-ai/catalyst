import {
  ToolsCustomFieldDefinitionTypeEnum as DefinitionType,
  BusinessPartnerPortalExtractionFieldOriginEnum as Origin,
  BusinessPartnerPortalExtractionFieldScopeEnum as Scope,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity-by-id.service.js';
import { BusinessPartnerPortalGetPurchaseInvoicePositionTaxesService } from '@app/business-partner-portal/purchase-invoice-position-tax/application/get/business-partner-portal-get-purchase-invoice-position-taxes.service.js';
import { BusinessPartnerPortalSupplierFiscalLocationService } from '@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-supplier-fiscal-location.service.js';
import { BusinessPartnerPortalGetSupplierDocumentsService } from '@app/business-partner-portal/supplier-document/application/get/business-partner-portal-get-supplier-documents.service.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_TAX_READER } from '@bridges/business-partner-portal/purchase-tax/index.js';
import { STORAGE_ACCOUNT_FILE_MANAGER } from '@bridges/storage-account/file-manager/index.js';
import { TOOLS_CUSTOM_FIELD_DEFINITION_READER } from '@bridges/tools/custom-field/index.js';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalExtractionStepTwoContextService } from './business-partner-portal-extraction-step-two-context.service.js';
import { BusinessPartnerPortalExtractionStepTwoCurrentValuesService } from './business-partner-portal-extraction-step-two-current-values.service.js';
import { BusinessPartnerPortalExtractionStepTwoDecisionService } from './business-partner-portal-extraction-step-two-decision.service.js';
import { BusinessPartnerPortalExtractionStepTwoUnrecoverableError } from './business-partner-portal-extraction-step-two-unrecoverable.error.js';

describe('BusinessPartnerPortalExtractionStepTwoContextService', () => {
  const decisionService = { main: vi.fn() };
  const currentValuesService = { main: vi.fn() };
  const getDocumentsService = { main: vi.fn() };
  const findLegalEntityService = { main: vi.fn() };
  const fileManager = { readFile: vi.fn() };
  const positionTaxesService = { main: vi.fn() };
  const fiscalLocationService = { main: vi.fn() };
  const taxReader = { findActivePurchaseTaxesByCountry: vi.fn() };
  const definitionReader = { listActiveDefinitions: vi.fn(), listActiveOptions: vi.fn() };
  let service: BusinessPartnerPortalExtractionStepTwoContextService;

  const field = (scope: Scope, origin: Origin, code: string, extra: object = {}) => ({
    scope,
    origin,
    code,
    dictionaryContext: `${code} context`,
    profileContext: null,
    admittedValues: [],
    choices: null,
    isRequired: false,
    ...extra,
  });

  const snapshot = { header: {}, positions: [], extraFields: [] };
  const STORED_DISCREPANCY = {
    scope: Scope.HEADER,
    origin: Origin.FIXED,
    code: 'invoiceDate',
    positionId: null,
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    decisionService.main.mockResolvedValue({
      decision: {
        isNeeded: true,
        requestedFields: [
          field(Scope.HEADER, Origin.FIXED, 'invoiceDate'),
          field(Scope.HEADER, Origin.CUSTOM, 'agencyCode'),
          field(Scope.HEADER, Origin.CUSTOM, 'cabinClass'),
          field(Scope.LINE, Origin.CUSTOM, 'services'),
        ],
        reasons: [],
        isDoubtUnresolved: false,
        doubtReview: null,
      },
      snapshot,
      stepTwoDiscrepancies: [STORED_DISCREPANCY],
    });
    currentValuesService.main.mockResolvedValue({
      header: { fixed: { invoiceDate: '2026-10-01' }, custom: {} },
      positions: [
        {
          id: 'pos-1',
          positionNumber: 1,
          fixed: {
            description: 'Flight',
            quantity: '2.00',
            unitPrice: '40.00',
            positionTotal: '80.00',
            discountAmount: '0.00',
            discountPercent: '0.00',
          },
          custom: {},
        },
      ],
    });
    positionTaxesService.main.mockResolvedValue([]);
    fiscalLocationService.main.mockResolvedValue(null);
    taxReader.findActivePurchaseTaxesByCountry.mockResolvedValue([]);
    findLegalEntityService.main.mockResolvedValue({
      id: 'le-1',
      tin: 'ESA70000021',
      rowAmountTolerance: '0.05',
      totalAmountTolerance: '0.10',
    });
    getDocumentsService.main.mockResolvedValue([
      {
        id: 'doc-1',
        legalEntityId: 'le-1',
        file: {
          filename: 'f.pdf',
          mimetype: 'application/pdf',
          relativePathSegments: ['a'],
          containerName: 'c',
          visibility: 'private',
        },
      },
    ]);
    fileManager.readFile.mockResolvedValue(Buffer.from('%PDF'));
    definitionReader.listActiveDefinitions.mockImplementation(async (entityType: string) =>
      entityType === 'BusinessPartnerPortalPurchaseInvoiceHeader'
        ? [
            { id: 'd-agency', key: 'agencyCode', type: DefinitionType.TEXT },
            { id: 'd-cabin', key: 'cabinClass', type: DefinitionType.SELECT },
          ]
        : [{ id: 'd-services', key: 'services', type: DefinitionType.MULTISELECT }],
    );
    definitionReader.listActiveOptions.mockImplementation(async (definitionId: string) =>
      definitionId === 'd-cabin'
        ? [
            { id: 'o-eco', code: 'ECONOMY', labelI18n: null },
            { id: 'o-biz', code: 'BUSINESS', labelI18n: null },
          ]
        : [{ id: 'o-bag', code: 'BAGGAGE', labelI18n: null }],
    );

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalExtractionStepTwoContextService,
        {
          provide: BusinessPartnerPortalExtractionStepTwoDecisionService,
          useValue: decisionService,
        },
        {
          provide: BusinessPartnerPortalExtractionStepTwoCurrentValuesService,
          useValue: currentValuesService,
        },
        {
          provide: BusinessPartnerPortalGetSupplierDocumentsService,
          useValue: getDocumentsService,
        },
        {
          provide: BusinessPartnerPortalFindLegalEntityByIdService,
          useValue: findLegalEntityService,
        },
        {
          provide: BusinessPartnerPortalGetPurchaseInvoicePositionTaxesService,
          useValue: positionTaxesService,
        },
        {
          provide: BusinessPartnerPortalSupplierFiscalLocationService,
          useValue: fiscalLocationService,
        },
        { provide: BUSINESS_PARTNER_PORTAL_PURCHASE_TAX_READER, useValue: taxReader },
        { provide: STORAGE_ACCOUNT_FILE_MANAGER, useValue: fileManager },
        { provide: TOOLS_CUSTOM_FIELD_DEFINITION_READER, useValue: definitionReader },
      ],
    }).compile();

    service = moduleRef.get(BusinessPartnerPortalExtractionStepTwoContextService);
  });

  it('reads the original document from storage with its media type', async () => {
    const { request } = await service.main('inv-1');

    expect(getDocumentsService.main).toHaveBeenCalledWith(
      { where: { purchaseInvoiceHeaderId: { eq: 'inv-1' } }, limit: 1 },
      undefined,
      undefined,
    );
    expect(fileManager.readFile).toHaveBeenCalledWith({
      filename: 'f.pdf',
      relativePathSegments: ['a'],
      containerName: 'c',
      visibility: 'private',
    });
    expect(request.document).toEqual({
      content: Buffer.from('%PDF'),
      mediaType: 'application/pdf',
      reference: 'doc-1',
    });
  });

  it('lists the stored positions as locators, with their amounts as numbers', async () => {
    const { request } = await service.main('inv-1');

    expect(request.positions).toEqual([
      {
        positionNumber: 1,
        description: 'Flight',
        quantity: 2,
        unitPrice: 40,
        positionTotal: 80,
        discountAmount: 0,
        discountPercent: 0,
        taxRate: null,
      },
    ]);
  });

  it('carries the line discount a position stores, with its printed percentage (BR-BPP-PURCHASE-INVOICE-HEADER-083)', async () => {
    currentValuesService.main.mockResolvedValue({
      header: { fixed: { invoiceDate: '2026-10-01' }, custom: {} },
      positions: [
        {
          id: 'pos-1',
          positionNumber: 1,
          fixed: {
            description: 'Room',
            quantity: '1.00',
            unitPrice: '82.24',
            positionTotal: '67.24',
            discountAmount: '15.00',
            discountPercent: '18.24',
          },
          custom: {},
        },
      ],
    });

    const { request } = await service.main('inv-1');

    expect(request.positions[0]).toMatchObject({
      unitPrice: 82.24,
      positionTotal: 67.24,
      discountAmount: 15,
      discountPercent: 18.24,
    });
  });

  it('gives each position the tax percentage it carries now', async () => {
    positionTaxesService.main.mockResolvedValue([
      { id: 'pt-1', purchaseInvoicePositionId: 'pos-1', taxId: null, percentage: '10.00' },
    ]);

    const { request } = await service.main('inv-1');

    expect(positionTaxesService.main).toHaveBeenCalledWith(
      { where: { purchaseInvoicePositionId: { in: ['pos-1'] } } },
      undefined,
      undefined,
    );
    expect(request.positions[0]?.taxRate).toBe(10);
  });

  it('exposes the tax rows of each position with no doubt review, for the line tax amount (BR-BPP-SUPPLIER-DOCUMENT-042)', async () => {
    positionTaxesService.main.mockResolvedValue([
      { id: 'pt-1', purchaseInvoicePositionId: 'pos-1', taxId: null, percentage: '10.00' },
    ]);

    const { positionTaxes, lineTax } = await service.main('inv-1');

    expect(lineTax).toBeNull();
    expect(positionTaxes).toEqual([
      { positionId: 'pos-1', taxes: [{ id: 'pt-1', percentage: 10 }] },
    ]);
  });

  it('requests the fields the decision chose, with their contexts', async () => {
    const { request } = await service.main('inv-1');

    expect(request.requestedFields.map((requested) => requested.code)).toEqual([
      'invoiceDate',
      'agencyCode',
      'cabinClass',
      'services',
    ]);
    expect(request.requestedFields[0]).toMatchObject({ dictionaryContext: 'invoiceDate context' });
  });

  it('gives a SELECT field the codes of its active options, as a single choice', async () => {
    const { request } = await service.main('inv-1');

    expect(
      request.requestedFields.find((requested) => requested.code === 'cabinClass')?.choices,
    ).toEqual({
      isMultiple: false,
      codes: ['ECONOMY', 'BUSINESS'],
    });
  });

  it('gives a MULTISELECT line field its codes, as a multiple choice', async () => {
    const { request } = await service.main('inv-1');

    expect(
      request.requestedFields.find((requested) => requested.code === 'services')?.choices,
    ).toEqual({
      isMultiple: true,
      codes: ['BAGGAGE'],
    });
  });

  it('resolves the value type of a fixed field from the fixed catalog', async () => {
    const { request } = await service.main('inv-1');

    expect(
      request.requestedFields.find((requested) => requested.code === 'invoiceDate')?.valueType,
    ).toBe('DATE');
  });

  describe('tax id of our company (BR-BPP-SUPPLIER-DOCUMENT-031)', () => {
    it('hands the tin of the legal entity master of the document, not the one stored on the header', async () => {
      currentValuesService.main.mockResolvedValue({
        header: {
          fixed: { invoiceDate: '2026-10-01', legalEntityTin: 'A70000047' },
          custom: {},
        },
        positions: [],
      });

      const { request } = await service.main('inv-1');

      expect(findLegalEntityService.main).toHaveBeenCalledWith('le-1');
      expect(request.legalEntityTin).toBe('ESA70000021');
    });

    it('hands null when the document has no legal entity, without reading any master', async () => {
      getDocumentsService.main.mockResolvedValue([
        {
          id: 'doc-1',
          legalEntityId: null,
          file: { filename: 'f.pdf', mimetype: 'application/pdf', relativePathSegments: ['a'] },
        },
      ]);

      const { request } = await service.main('inv-1');

      expect(request.legalEntityTin).toBeNull();
      expect(findLegalEntityService.main).not.toHaveBeenCalled();
    });

    it('hands null when the legal entity no longer exists', async () => {
      findLegalEntityService.main.mockResolvedValue(null);

      expect((await service.main('inv-1')).request.legalEntityTin).toBeNull();
    });

    it('hands null when there is nothing to ask, without reading the document', async () => {
      decisionService.main.mockResolvedValue({
        decision: {
          isNeeded: false,
          requestedFields: [],
          reasons: [],
          isDoubtUnresolved: false,
          doubtReview: null,
        },
        snapshot,
        stepTwoDiscrepancies: [],
      });

      expect((await service.main('inv-1')).request.legalEntityTin).toBeNull();
      expect(findLegalEntityService.main).not.toHaveBeenCalled();
    });
  });

  it('resolves the value type of a custom field from its definition', async () => {
    const { request } = await service.main('inv-1');
    const typeOf = (code: string) =>
      request.requestedFields.find((requested) => requested.code === code)?.valueType;

    expect(typeOf('agencyCode')).toBe('TEXT');
    expect(typeOf('cabinClass')).toBe('SELECT');
    expect(typeOf('services')).toBe('MULTISELECT');
  });

  it('resolves UNSUPPORTED for a field no catalog or definition knows', async () => {
    decisionService.main.mockResolvedValue({
      decision: {
        isNeeded: true,
        requestedFields: [
          field(Scope.HEADER, Origin.FIXED, 'unknownFixed'),
          field(Scope.HEADER, Origin.CUSTOM, 'unknownCustom'),
        ],
        reasons: [],
        isDoubtUnresolved: false,
        doubtReview: null,
      },
      snapshot,
    });

    const { request } = await service.main('inv-1');

    expect(request.requestedFields.map((requested) => requested.valueType)).toEqual([
      'UNSUPPORTED',
      'UNSUPPORTED',
    ]);
  });

  it('gives every other field no choices', async () => {
    const { request } = await service.main('inv-1');

    expect(
      request.requestedFields.find((requested) => requested.code === 'agencyCode')?.choices,
    ).toBeNull();
    expect(
      request.requestedFields.find((requested) => requested.code === 'invoiceDate')?.choices,
    ).toBeNull();
  });

  it('describes the custom fields by their type and options, keyed by scope and code', async () => {
    const { customFields } = await service.main('inv-1');

    expect(customFields).toMatchObject({
      'HEADER:agencyCode': { type: 'TEXT', options: [] },
      'HEADER:cabinClass': {
        type: 'SELECT',
        options: [
          { id: 'o-eco', code: 'ECONOMY' },
          { id: 'o-biz', code: 'BUSINESS' },
        ],
      },
      'LINE:services': { type: 'MULTISELECT', options: [{ id: 'o-bag', code: 'BAGGAGE' }] },
    });
  });

  it('reads an ENCRYPTED custom field as ENCRYPTED, so its plaintext is never traced', async () => {
    definitionReader.listActiveDefinitions.mockResolvedValue([
      { id: 'd-secret', key: 'agencyCode', type: DefinitionType.ENCRYPTED },
    ]);

    expect((await service.main('inv-1')).customFields['HEADER:agencyCode']).toEqual({
      type: 'ENCRYPTED',
      options: [],
    });
  });

  it('returns the current values and the snapshot the reconciliation compares against', async () => {
    const context = await service.main('inv-1');

    expect(context.snapshot).toBe(snapshot);
    expect(context.current.header.fixed).toEqual({ invoiceDate: '2026-10-01' });
    expect(context.requestedFields).toBe(context.request.requestedFields);
  });

  it('carries the discrepancies the invoice stores, also when there is nothing to ask', async () => {
    decisionService.main.mockResolvedValue({
      decision: {
        isNeeded: false,
        requestedFields: [],
        reasons: [],
        isDoubtUnresolved: false,
        doubtReview: null,
      },
      snapshot,
      stepTwoDiscrepancies: [STORED_DISCREPANCY],
    });

    expect((await service.main('inv-1')).stepTwoDiscrepancies).toEqual([STORED_DISCREPANCY]);
    expect((await service.main('inv-1')).request.requestedFields).toEqual([]);
  });

  describe('doubtful invoice', () => {
    const doubtReview = { reasons: [], stepOneReading: { header: {} } };
    const doubtful = (requestedFields: unknown[], review: unknown = doubtReview) =>
      decisionService.main.mockResolvedValue({
        decision: {
          isNeeded: true,
          requestedFields,
          reasons: [],
          isDoubtUnresolved: true,
          doubtReview: review,
        },
        snapshot,
      });

    it('puts the doubt review in the request, next to the profile fields', async () => {
      const { request, requestedFields } = await service.main('inv-1');
      expect(request.doubtReview).toBeNull();
      expect(requestedFields.length).toBeGreaterThan(0);

      doubtful([field(Scope.HEADER, Origin.FIXED, 'invoiceDate')]);
      const context = await service.main('inv-1');

      expect(context.request.doubtReview).toMatchObject(doubtReview);
      expect(context.request.requestedFields).toHaveLength(1);
      expect(context.isDoubtUnresolved).toBe(true);
    });

    it('reads the document even without a profile field when a review is asked', async () => {
      doubtful([]);

      const context = await service.main('inv-1');

      expect(fileManager.readFile).toHaveBeenCalled();
      expect(context.request.document.mediaType).toBe('application/pdf');
    });

    it('reads nothing when the doubt is unresolved but already reviewed and no field is asked', async () => {
      doubtful([], null);

      const context = await service.main('inv-1');

      expect(context.isDoubtUnresolved).toBe(true);
      expect(context.request.doubtReview).toBeNull();
      expect(fileManager.readFile).not.toHaveBeenCalled();
    });
  });

  describe('line tax context of the doubt review (BR-BPP-PURCHASE-INVOICE-HEADER-080)', () => {
    const OCR_DATA = {
      header: { subtotal: 427.09, total: 435 },
      lines: [{ quantity: 1, unitPrice: 87, amount: 87, taxRate: 10 }],
      taxes: [
        { kind: 'TAX', rate: 10, taxableAmount: 79.09, taxAmount: 7.91 },
        { kind: 'TAX', rate: null, taxableAmount: 348, taxAmount: 0 },
      ],
    };
    const tax = (id: string, percentage: number, extra: object = {}) => ({
      id,
      code: id,
      percentage,
      category: 'STANDARD_VAT',
      administrativeAreaLevel1Id: null,
      fiscalPositionIds: [],
      ...extra,
    });

    const askReview = (businessPartnerId: string | null, ocrData: unknown = OCR_DATA) => {
      decisionService.main.mockResolvedValue({
        decision: {
          isNeeded: true,
          requestedFields: [],
          reasons: [],
          isDoubtUnresolved: true,
          doubtReview: { reasons: [], stepOneReading: {} },
        },
        snapshot,
        stepTwoDiscrepancies: [],
      });
      currentValuesService.main.mockResolvedValue({
        header: { fixed: { businessPartnerId }, custom: {} },
        positions: [],
      });
      getDocumentsService.main.mockResolvedValue([
        {
          id: 'doc-1',
          legalEntityId: 'le-1',
          ocrData,
          file: { filename: 'f.pdf', mimetype: 'application/pdf', relativePathSegments: ['a'] },
        },
      ]);
    };

    it('gives the printed summary and the catalog percentages of the supplier country, without withholdings', async () => {
      askReview('bp-1');
      fiscalLocationService.main.mockResolvedValue({
        countryId: 'IT',
        administrativeAreaLevel1Id: null,
      });
      taxReader.findActivePurchaseTaxesByCountry.mockResolvedValue([
        tax('vat-22', 22),
        tax('vat-10', 10),
        tax('vat-10b', 10),
        tax('irpf', 15, { category: 'WITHHOLDING' }),
      ]);

      const { request, lineTax } = await service.main('inv-1');

      expect(fiscalLocationService.main).toHaveBeenCalledWith('bp-1', undefined);
      expect(taxReader.findActivePurchaseTaxesByCountry).toHaveBeenCalledWith('IT');
      expect(request.doubtReview?.printedTaxSummary).toEqual(OCR_DATA.taxes);
      expect(request.doubtReview?.catalogTaxPercentages).toEqual([10, 22]);
      expect(lineTax?.catalog?.map(({ id }) => id)).toEqual(['vat-22', 'vat-10', 'vat-10b']);
    });

    it('gives the territorial selection of the supplier region', async () => {
      askReview('bp-1');
      fiscalLocationService.main.mockResolvedValue({
        countryId: 'ES',
        administrativeAreaLevel1Id: 'CAN',
      });
      taxReader.findActivePurchaseTaxesByCountry.mockResolvedValue([
        tax('vat-21', 21),
        tax('igic-7', 7, { administrativeAreaLevel1Id: 'CAN' }),
      ]);

      const { request } = await service.main('inv-1');

      expect(request.doubtReview?.catalogTaxPercentages).toEqual([7]);
    });

    it.each([
      ['an invoice without supplier', null, { countryId: 'IT', administrativeAreaLevel1Id: null }],
      ['a supplier without billing address', 'bp-1', null],
    ])(
      'gives no catalog for %s, and does not read the tax catalog',
      async (_label, partner, location) => {
        askReview(partner);
        fiscalLocationService.main.mockResolvedValue(location);

        const { request, lineTax } = await service.main('inv-1');

        expect(request.doubtReview?.catalogTaxPercentages).toBeNull();
        expect(lineTax?.catalog).toBeNull();
        expect(taxReader.findActivePurchaseTaxesByCountry).not.toHaveBeenCalled();
      },
    );

    it('hands the printed figures, the tolerances of the legal entity and the position taxes', async () => {
      askReview('bp-1');
      fiscalLocationService.main.mockResolvedValue(null);

      const { lineTax } = await service.main('inv-1');

      expect(lineTax?.printed?.total).toBe(435);
      expect(lineTax?.tolerances).toEqual({ rowAmountTolerance: 0.05, totalAmountTolerance: 0.1 });
    });

    it('uses a tolerance of 0.01 when the document has no legal entity', async () => {
      askReview('bp-1');
      getDocumentsService.main.mockResolvedValue([
        {
          id: 'doc-1',
          legalEntityId: null,
          ocrData: OCR_DATA,
          file: { filename: 'f.pdf', mimetype: 'application/pdf', relativePathSegments: ['a'] },
        },
      ]);

      const { lineTax } = await service.main('inv-1');

      expect(lineTax?.tolerances).toEqual({ rowAmountTolerance: 0.01, totalAmountTolerance: 0.01 });
    });

    it('gives an empty summary and no printed figures when ocrData has not the expected shape', async () => {
      askReview('bp-1', { unexpected: true });

      const { request, lineTax } = await service.main('inv-1');

      expect(request.doubtReview?.printedTaxSummary).toEqual([]);
      expect(lineTax?.printed).toBeNull();
    });

    it('reads no supplier or catalog when no doubt review is asked', async () => {
      const { lineTax } = await service.main('inv-1');

      expect(lineTax).toBeNull();
      expect(fiscalLocationService.main).not.toHaveBeenCalled();
    });
  });

  it.each([
    ['no document', []],
    ['a document without a stored file', [{ id: 'doc-1', file: null }]],
  ])('is unrecoverable with %s', async (_label, documents) => {
    getDocumentsService.main.mockResolvedValue(documents);

    await expect(service.main('inv-1')).rejects.toBeInstanceOf(
      BusinessPartnerPortalExtractionStepTwoUnrecoverableError,
    );
  });
});
