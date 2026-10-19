// The tenant scoping is NOT decided here — `@TenantConstraint` composes the constraint on the
// transport (see `business-partner-portal-supplier-document-tenant-isolation.spec.ts`). This
// handler must hand the query and the constraint it receives to the standard paginate service
// untouched, and return its pagination as is.
import { IamAccount } from '@api/graphql.js';
import { BusinessPartnerPortalPaginateSupplierDocumentsService } from '@app/business-partner-portal/supplier-document/index.js';
import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import { BusinessPartnerPortalPaginateSupplierDocumentTenantHandler } from './business-partner-portal-paginate-supplier-document-tenant.handler.js';

const account = {} as IamAccount;
const handlerMeta = { timezone: 'UTC' };

describe('BusinessPartnerPortalPaginateSupplierDocumentTenantHandler', () => {
  let handler: BusinessPartnerPortalPaginateSupplierDocumentTenantHandler;
  const paginateService = { main: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPaginateSupplierDocumentTenantHandler,
        {
          provide: BusinessPartnerPortalPaginateSupplierDocumentsService,
          useValue: paginateService,
        },
      ],
    }).compile();

    handler = moduleRef.get(BusinessPartnerPortalPaginateSupplierDocumentTenantHandler);
  });

  it('delegates to the standard paginate service with the received query and constraint and returns its pagination', async () => {
    const query = { limit: 10, offset: 0 };
    const constraint = { where: { tenantId: { in: ['tenant-a'] } } };
    const pagination = { total: 1, count: 1, rows: [{ id: 'doc-1' }] };
    paginateService.main.mockResolvedValue(pagination);

    const result = await handler.main(account, query, constraint, handlerMeta);

    expect(paginateService.main).toHaveBeenCalledWith(query, constraint, handlerMeta);
    expect(result).toEqual(pagination);
  });

  it('omits the internal notes from every row even when the service returns them', async () => {
    const pagination = {
      total: 2,
      count: 2,
      rows: [
        { id: 'doc-1', status: 'UPLOADED', notes: 'internal remark' },
        { id: 'doc-2', status: 'VALIDATED', notes: null },
      ],
    };
    paginateService.main.mockResolvedValue(pagination);

    const result = await handler.main(account, { limit: 10 }, undefined, handlerMeta);

    expect(result.rows).toEqual([
      { id: 'doc-1', status: 'UPLOADED' },
      { id: 'doc-2', status: 'VALIDATED' },
    ]);
    expect(result.rows.every((row) => !('notes' in row))).toBe(true);
    expect(result.total).toBe(2);
  });

  // Relations and malformed shapes are rejected by `@TenantConstraint` before this handler runs.
  // The one BC rule left is the internal `notes` column: never filtered, sorted or aggregated.
  it.each<[string, unknown, unknown]>([
    ['query.where on notes', { where: { notes: { iLike: '%x%' } } }, undefined],
    ['constraint.where on notes', undefined, { where: { notes: { iLike: '%x%' } } }],
    ['query.order on notes', { order: [{ field: 'notes', dir: 'asc' }] }, undefined],
    [
      'query.aggregation field on notes',
      { aggregation: { fields: [{ fn: 'max', field: 'notes' }] } },
      undefined,
    ],
    [
      'constraint.aggregation groupBy on notes',
      undefined,
      { aggregation: { fields: [{ fn: 'count', field: 'id' }], groupBy: ['notes'] } },
    ],
  ])('rejects %s with a 400 and never calls the service', async (_label, query, constraint) => {
    const call = handler.main(account, query as never, constraint as never, handlerMeta);

    await expect(call).rejects.toThrow(BadRequestException);
    await expect(call).rejects.toMatchObject({
      response: { translation: 'businessPartnerPortal.error.tenantReadStatementNotAllowed' },
    });
    expect(paginateService.main).not.toHaveBeenCalled();
  });

  it('accepts an aggregation over an own column and hands it to the service', async () => {
    const query = { aggregation: { fields: [{ fn: 'max', field: 'createdAt' }] } };
    paginateService.main.mockResolvedValue({ total: 0, count: 0, rows: [] });

    await handler.main(account, query as never, undefined, handlerMeta);

    expect(paginateService.main).toHaveBeenCalledWith(query, undefined, handlerMeta);
  });
});
