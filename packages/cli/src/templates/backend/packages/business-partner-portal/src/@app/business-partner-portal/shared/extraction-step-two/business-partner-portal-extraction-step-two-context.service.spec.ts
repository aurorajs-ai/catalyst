import {
  ToolsCustomFieldDefinitionTypeEnum as DefinitionType,
  BusinessPartnerPortalExtractionFieldOriginEnum as Origin,
  BusinessPartnerPortalExtractionFieldScopeEnum as Scope,
} from '@api/graphql.js';
import { BusinessPartnerPortalGetSupplierDocumentsService } from '@app/business-partner-portal/supplier-document/application/get/business-partner-portal-get-supplier-documents.service.js';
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
  const fileManager = { readFile: vi.fn() };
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

  const snapshot = { header: { confidence: {} }, positions: [], extraFields: [] };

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
      },
      snapshot,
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
          },
          custom: {},
        },
      ],
    });
    getDocumentsService.main.mockResolvedValue([
      {
        id: 'doc-1',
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
    });
  });

  it('lists the stored positions as locators, with their amounts as numbers', async () => {
    const { request } = await service.main('inv-1');

    expect(request.positions).toEqual([
      { positionNumber: 1, description: 'Flight', quantity: 2, unitPrice: 40, positionTotal: 80 },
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

  it('hands over the doubt-causing codes of the decision, so the worker judges them on the same data', async () => {
    decisionService.main.mockResolvedValue({
      ...(await decisionService.main()),
      doubtCausingCodes: ['totalAmount'],
    });

    expect((await service.main('inv-1')).doubtCausingCodes).toEqual(['totalAmount']);
  });

  it('reads nothing from storage nor the definitions when there is nothing to request', async () => {
    decisionService.main.mockResolvedValue({
      decision: { isNeeded: false, requestedFields: [], reasons: [] },
      snapshot,
      doubtCausingCodes: ['totalAmount'],
    });

    const context = await service.main('inv-1');

    expect(context.requestedFields).toEqual([]);
    expect(context.doubtCausingCodes).toEqual(['totalAmount']);
    expect(fileManager.readFile).not.toHaveBeenCalled();
    expect(definitionReader.listActiveDefinitions).not.toHaveBeenCalled();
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
