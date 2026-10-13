// BR-BPP-SUPPLIER-DOCUMENT-017: the back-office get never returns a LINKED document (it
// belongs to the purchase invoice). The exclusion is ANDed into the constraint, so a client
// filter can only narrow it, whatever the constraint shape.
import { BusinessPartnerPortalSupplierDocumentStatusEnum } from '@api/graphql.js';
import { BusinessPartnerPortalGetSupplierDocumentsService } from '@app/business-partner-portal/supplier-document/application/get/business-partner-portal-get-supplier-documents.service.js';
import type { QueryStatement } from '@aurorajs.dev/core-back';
import { Test } from '@nestjs/testing';

import { BusinessPartnerPortalGetSupplierDocumentsHandler } from './business-partner-portal-get-supplier-documents.handler.js';

const NOT_LINKED = {
  status: { ne: BusinessPartnerPortalSupplierDocumentStatusEnum.LINKED },
};

describe('BusinessPartnerPortalGetSupplierDocumentsHandler — LINKED exclusion', () => {
  let handler: BusinessPartnerPortalGetSupplierDocumentsHandler;
  const service = { main: vi.fn() };
  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };
  const queryStatement: QueryStatement = { limit: 10 };

  beforeEach(async () => {
    vi.clearAllMocks();
    service.main.mockResolvedValue([]);

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalGetSupplierDocumentsHandler,
        { provide: BusinessPartnerPortalGetSupplierDocumentsService, useValue: service },
      ],
    }).compile();

    handler = moduleRef.get(BusinessPartnerPortalGetSupplierDocumentsHandler);
  });

  const constraintSentToService = () => service.main.mock.calls[0][1] as QueryStatement;

  it('adds the exclusion when there is no constraint', async () => {
    await handler.main(queryStatement, undefined, handlerMeta as any);

    expect(constraintSentToService()).toEqual({ where: NOT_LINKED });
  });

  it('adds the exclusion to a constraint without where, keeping the rest of it', async () => {
    await handler.main(
      queryStatement,
      { relations: ['purchaseInvoiceHeader'] } as any,
      handlerMeta as any,
    );

    expect(constraintSentToService()).toEqual({
      relations: ['purchaseInvoiceHeader'],
      where: NOT_LINKED,
    });
  });

  it('ANDs the exclusion with the where of the client constraint, so it can only narrow', async () => {
    const clientWhere = { status: { eq: BusinessPartnerPortalSupplierDocumentStatusEnum.LINKED } };

    await handler.main(queryStatement, { where: clientWhere } as any, handlerMeta as any);

    expect(constraintSentToService()).toEqual({ where: { and: [clientWhere, NOT_LINKED] } });
  });

  it('forwards the query statement and the handler meta untouched', async () => {
    await handler.main(queryStatement, undefined, handlerMeta as any);

    expect(service.main).toHaveBeenCalledWith(queryStatement, expect.anything(), handlerMeta);
  });
});
