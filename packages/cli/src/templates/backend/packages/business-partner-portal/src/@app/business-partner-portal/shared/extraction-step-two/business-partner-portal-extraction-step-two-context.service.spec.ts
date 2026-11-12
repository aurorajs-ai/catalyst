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

  const snapshot = { header: {}, positions: [], extraFields: [] };
  const closedDoubt = {
    isReconciliationRequested: false,
    isDoubtOpen: false,
    reconciledFields: [],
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
        ...closedDoubt,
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
        ...closedDoubt,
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

  it('hands over the doubt state of the decision, so the worker judges on the same data', async () => {
    decisionService.main.mockResolvedValue({
      decision: {
        ...(await decisionService.main()).decision,
        isDoubtOpen: true,
        isReconciliationRequested: false,
      },
      snapshot,
    });

    const context = await service.main('inv-1');

    expect(context.isDoubtOpen).toBe(true);
    expect(context.isReconciliationRequested).toBe(false);
    expect(context.request.reconciliation).toBeNull();
  });

  describe('the reconciliation request', () => {
    const stepOneSnapshot = {
      header: {
        subtotal: 221.21,
        taxAmount: 40.15,
        totalAmount: 235.54,
        confidence: { subtotal: 0.4 },
      },
      positions: [
        { position: { positionNumber: 1, description: 'Rental' }, taxes: [{ percentage: 21 }] },
        { position: { positionNumber: 2, description: 'Fuel' } },
      ],
      taxBreakdowns: [{ percentage: 21, base: 221.21, amount: 40.15 }],
      extraFields: [],
      doubtReasons: [{ code: 'TOTALS_DO_NOT_RECONCILE', detail: { difference: 25.82 } }],
    };

    beforeEach(() => {
      decisionService.main.mockResolvedValue({
        decision: {
          isNeeded: true,
          requestedFields: [field(Scope.HEADER, Origin.CUSTOM, 'agencyCode')],
          isDoubtOpen: true,
          isReconciliationRequested: true,
          reconciledFields: [
            field(Scope.HEADER, Origin.FIXED, 'totalAmount', {
              dictionaryContext: 'Amount charged',
              profileContext: 'Bottom right',
              admittedValues: [],
            }),
          ],
          reasons: [],
        },
        snapshot: stepOneSnapshot,
      });
    });

    it('carries the step 1 reading of the snapshot, its doubt reasons and the context of the folded fields', async () => {
      const { request } = await service.main('inv-1');

      expect(request.reconciliation).toEqual({
        stepOneReading: {
          header: stepOneSnapshot.header,
          positions: [
            { position: stepOneSnapshot.positions[0]!.position, taxes: [{ percentage: 21 }] },
            { position: stepOneSnapshot.positions[1]!.position, taxes: undefined },
          ],
          taxBreakdowns: stepOneSnapshot.taxBreakdowns,
        },
        doubtReasons: stepOneSnapshot.doubtReasons,
        fieldContexts: [
          {
            code: 'totalAmount',
            dictionaryContext: 'Amount charged',
            profileContext: 'Bottom right',
            admittedValues: [],
          },
        ],
      });
    });

    it('does not list the folded field as a profile field', async () => {
      const { request, requestedFields } = await service.main('inv-1');

      expect(request.requestedFields.map(({ code }) => code)).toEqual(['agencyCode']);
      expect(requestedFields.map(({ code }) => code)).toEqual(['agencyCode']);
    });

    it('reads the document and the definitions even with no profile field to ask', async () => {
      decisionService.main.mockResolvedValue({
        decision: {
          isNeeded: true,
          requestedFields: [],
          isDoubtOpen: true,
          isReconciliationRequested: true,
          reconciledFields: [],
          reasons: [],
        },
        snapshot: stepOneSnapshot,
      });

      const context = await service.main('inv-1');

      expect(fileManager.readFile).toHaveBeenCalledTimes(1);
      expect(context.request.requestedFields).toEqual([]);
      expect(context.request.reconciliation).not.toBeNull();
    });

    it('reads an invoice without snapshot as having read nothing', async () => {
      decisionService.main.mockResolvedValue({
        decision: { ...(await decisionService.main()).decision },
        snapshot: null,
      });

      const { request } = await service.main('inv-1');

      expect(request.reconciliation).toMatchObject({
        stepOneReading: { header: {}, positions: [], taxBreakdowns: [] },
        doubtReasons: [],
      });
    });
  });

  it('reads nothing from storage nor the definitions when there is nothing to ask', async () => {
    decisionService.main.mockResolvedValue({
      decision: {
        isNeeded: false,
        requestedFields: [],
        reasons: [],
        isDoubtOpen: true,
        isReconciliationRequested: false,
        reconciledFields: [],
      },
      snapshot,
    });

    const context = await service.main('inv-1');

    expect(context.requestedFields).toEqual([]);
    expect(context.isDoubtOpen).toBe(true);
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
