import type { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import {
  BusinessPartnerPortalExtractionFieldOriginEnum as ORIGIN,
  BusinessPartnerPortalExtractionFieldScopeEnum as SCOPE,
} from '@api/graphql.js';
import { BusinessPartnerPortalGetExtractionTemplateFieldsHandler } from '@app/business-partner-portal/extraction-template-field/application/get/business-partner-portal-get-extraction-template-fields.handler.js';
import { BusinessPartnerPortalGetLegalEntityExtractionFieldsHandler } from '@app/business-partner-portal/legal-entity-extraction-field/application/get/business-partner-portal-get-legal-entity-extraction-fields.handler.js';
import { BusinessPartnerPortalGetPartnerExtractionFieldsHandler } from '@app/business-partner-portal/partner-extraction-field/application/get/business-partner-portal-get-partner-extraction-fields.handler.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdHandler } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.handler.js';

import { BusinessPartnerPortalExtractionProfileService } from './business-partner-portal-extraction-profile.service.js';

interface Header {
  id: string;
  businessPartnerId: string | null;
  legalEntityId: string | null;
}

interface StoredRow {
  extractionFieldId: string;
  isRequired: boolean;
  context: string | null;
  admittedValues: string[] | null;
  legalEntityId?: string;
  businessPartnerId?: string;
}

const DICTIONARY = {
  f1: { scope: SCOPE.HEADER, origin: ORIGIN.FIXED, code: 'invoiceDate', context: 'D1' },
  f2: { scope: SCOPE.HEADER, origin: ORIGIN.FIXED, code: 'currency', context: 'D2' },
} as const;

function stored(
  fieldId: keyof typeof DICTIONARY,
  owner: Pick<StoredRow, 'legalEntityId' | 'businessPartnerId'>,
  values: Partial<StoredRow> = {},
): StoredRow {
  return {
    extractionFieldId: fieldId,
    isRequired: false,
    context: null,
    admittedValues: null,
    ...owner,
    ...values,
  };
}

const handlerMeta: HandlerMeta = { timezone: 'UTC', repositoryOptions: { transaction: {} } };

/**
 * In-memory doubles of the generated read handlers: each `get` filters its table by the `eq`
 * conditions of the received `where` and, like the real eager-load, attaches the dictionary
 * field only when `relations.extractionField` is asked for.
 */
async function build(data: {
  headers: Header[];
  globalRows?: StoredRow[];
  legalEntityRows?: StoredRow[];
  partnerRows?: StoredRow[];
}) {
  const globalRows = data.globalRows ?? [];
  const legalEntityRows = data.legalEntityRows ?? [];
  const partnerRows = data.partnerRows ?? [];

  const fakeGet = (table: StoredRow[]) => ({
    main: vi.fn(
      async (query?: QueryStatement, _constraint?: QueryStatement, _meta?: HandlerMeta) => {
        const where = (query?.where ?? {}) as Record<string, { eq: string }>;
        return table
          .filter((candidate) =>
            Object.entries(where).every(
              ([property, { eq }]) => candidate[property as keyof StoredRow] === eq,
            ),
          )
          .map((candidate) => ({
            ...candidate,
            ...(query?.relations?.extractionField
              ? {
                  extractionField:
                    DICTIONARY[candidate.extractionFieldId as keyof typeof DICTIONARY],
                }
              : {}),
          }));
      },
    ),
  });

  const findHeader = {
    main: vi.fn(async (id: string) => {
      const header = data.headers.find((candidate) => candidate.id === id);
      if (!header) throw new NotFoundException(`header ${id} not found`);
      return header;
    }),
  };
  const getGlobal = fakeGet(globalRows);
  const getLegalEntity = fakeGet(legalEntityRows);
  const getPartner = fakeGet(partnerRows);

  const moduleRef = await Test.createTestingModule({
    providers: [
      BusinessPartnerPortalExtractionProfileService,
      { provide: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdHandler, useValue: findHeader },
      { provide: BusinessPartnerPortalGetExtractionTemplateFieldsHandler, useValue: getGlobal },
      {
        provide: BusinessPartnerPortalGetLegalEntityExtractionFieldsHandler,
        useValue: getLegalEntity,
      },
      { provide: BusinessPartnerPortalGetPartnerExtractionFieldsHandler, useValue: getPartner },
    ],
  }).compile();

  return {
    service: moduleRef.get(BusinessPartnerPortalExtractionProfileService),
    findHeader,
    getGlobal,
    getLegalEntity,
    getPartner,
    globalRows,
    legalEntityRows,
  };
}

const invoice = (id: string, businessPartnerId: string | null, legalEntityId: string | null) => ({
  id,
  businessPartnerId,
  legalEntityId,
});

describe('BusinessPartnerPortalExtractionProfileService', () => {
  it('merges the three levels of the invoice, the supplier row winning whole', async () => {
    const { service } = await build({
      headers: [invoice('inv', 'S1', 'L1')],
      globalRows: [stored('f1', {}, { context: 'G' }), stored('f2', {}, { context: 'G2' })],
      legalEntityRows: [stored('f1', { legalEntityId: 'L1' }, { context: 'L', isRequired: true })],
      partnerRows: [
        stored('f1', { businessPartnerId: 'S1' }, { context: 'S', admittedValues: ['A'] }),
      ],
    });

    const result = await service.main('inv');

    expect(result).toEqual([
      expect.objectContaining({
        code: 'currency',
        profileContext: 'G2',
        dictionaryContext: 'D2',
      }),
      expect.objectContaining({
        code: 'invoiceDate',
        profileContext: 'S',
        dictionaryContext: 'D1',
        isRequired: false,
        admittedValues: ['A'],
      }),
    ]);
  });

  it('does not read the supplier level when the invoice has no supplier', async () => {
    const { service, getPartner, getLegalEntity } = await build({
      headers: [invoice('inv', null, 'L1')],
      globalRows: [stored('f1', {}, { context: 'G' })],
      legalEntityRows: [stored('f1', { legalEntityId: 'L1' }, { context: 'L' })],
    });

    const result = await service.main('inv');

    expect(getPartner.main).not.toHaveBeenCalled();
    expect(getLegalEntity.main).toHaveBeenCalledTimes(1);
    expect(result[0].profileContext).toBe('L');
  });

  it('does not read the legal-entity level when the invoice has no legal entity', async () => {
    const { service, getPartner, getLegalEntity } = await build({
      headers: [invoice('inv', 'S1', null)],
      globalRows: [stored('f1', {}, { context: 'G' })],
      partnerRows: [stored('f1', { businessPartnerId: 'S1' }, { context: 'S' })],
    });

    const result = await service.main('inv');

    expect(getLegalEntity.main).not.toHaveBeenCalled();
    expect(getPartner.main).toHaveBeenCalledTimes(1);
    expect(result[0].profileContext).toBe('S');
  });

  it('returns only the global rows for an invoice with neither supplier nor legal entity', async () => {
    const { service } = await build({
      headers: [invoice('inv', null, null)],
      globalRows: [stored('f1', {}, { context: 'G' })],
      legalEntityRows: [stored('f1', { legalEntityId: 'L1' }, { context: 'L' })],
      partnerRows: [stored('f1', { businessPartnerId: 'S1' }, { context: 'S' })],
    });

    const result = await service.main('inv');

    expect(result).toHaveLength(1);
    expect(result[0].profileContext).toBe('G');
  });

  it("ignores another legal entity's rows and another supplier's rows", async () => {
    const { service } = await build({
      headers: [invoice('inv', 'S1', 'L1')],
      legalEntityRows: [stored('f1', { legalEntityId: 'L2' }, { context: 'other L' })],
      partnerRows: [stored('f2', { businessPartnerId: 'S2' }, { context: 'other S' })],
    });

    expect(await service.main('inv')).toEqual([]);
  });

  it('returns an empty profile when no level has a row', async () => {
    const { service } = await build({ headers: [invoice('inv', 'S1', 'L1')] });

    expect(await service.main('inv')).toEqual([]);
  });

  it('propagates the not-found error of an unknown invoice and reads nothing else', async () => {
    const { service, getGlobal, getLegalEntity, getPartner } = await build({ headers: [] });

    await expect(service.main('missing')).rejects.toBeInstanceOf(NotFoundException);

    expect(getGlobal.main).not.toHaveBeenCalled();
    expect(getLegalEntity.main).not.toHaveBeenCalled();
    expect(getPartner.main).not.toHaveBeenCalled();
  });

  it('passes the handlerMeta to every read', async () => {
    const { service, findHeader, getGlobal, getLegalEntity, getPartner } = await build({
      headers: [invoice('inv', 'S1', 'L1')],
    });

    await service.main('inv', handlerMeta);

    expect(findHeader.main).toHaveBeenCalledWith('inv', undefined, handlerMeta);
    for (const getHandler of [getGlobal, getLegalEntity, getPartner]) {
      expect(getHandler.main).toHaveBeenCalledTimes(1);
      expect(getHandler.main.mock.calls[0][2]).toBe(handlerMeta);
    }
  });

  it('filters each owned level by the owner of the invoice and eager-loads the dictionary field everywhere', async () => {
    const { service, getGlobal, getLegalEntity, getPartner } = await build({
      headers: [invoice('inv', 'S1', 'L1')],
    });

    await service.main('inv');

    expect(getGlobal.main.mock.calls[0][0]).toEqual({ relations: { extractionField: true } });
    expect(getLegalEntity.main.mock.calls[0][0]).toEqual({
      where: { legalEntityId: { eq: 'L1' } },
      relations: { extractionField: true },
    });
    expect(getPartner.main.mock.calls[0][0]).toEqual({
      where: { businessPartnerId: { eq: 'S1' } },
      relations: { extractionField: true },
    });
  });

  it('fails visibly when a configuration row comes back without its dictionary field', async () => {
    const { service, getGlobal } = await build({ headers: [invoice('inv', null, null)] });
    getGlobal.main.mockResolvedValue([{ ...stored('f1', {}), extractionField: null }]);

    await expect(service.main('inv')).rejects.toThrow(/f1/);
  });

  describe('a template change reaches every invoice without copying rows', () => {
    it('shows a changed global row to two suppliers without own rows, not to a supplier with its own row', async () => {
      const { service, globalRows } = await build({
        headers: [
          invoice('inv-1', 'S1', null),
          invoice('inv-2', 'S2', null),
          invoice('inv-3', 'S3', null),
        ],
        globalRows: [stored('f1', {}, { context: 'G' })],
        partnerRows: [stored('f1', { businessPartnerId: 'S3' }, { context: 'own' })],
      });

      globalRows[0].context = 'G2';

      expect((await service.main('inv-1'))[0].profileContext).toBe('G2');
      expect((await service.main('inv-2'))[0].profileContext).toBe('G2');
      expect((await service.main('inv-3'))[0].profileContext).toBe('own');
    });

    it('shows a changed legal-entity row to its invoices', async () => {
      const { service, legalEntityRows } = await build({
        headers: [invoice('inv', 'S1', 'L1')],
        legalEntityRows: [stored('f1', { legalEntityId: 'L1' }, { isRequired: false })],
      });

      legalEntityRows[0].isRequired = true;

      expect((await service.main('inv'))[0].isRequired).toBe(true);
    });
  });
});
