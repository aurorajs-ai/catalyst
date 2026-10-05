/**
 * Unit-level isolation spec for the supplier-document TENANT reads (`tenant/paginate` and
 * `tenant/find-by-id`), over both transports.
 *
 * `supplier-document` declares `hasTenant: false` with a nullable `tenantId`, so the scoping lives
 * ONLY in the `@TenantConstraint` on each resolver/controller method. That decorator wraps
 * `descriptor.value`, so calling the decorated method directly exercises the same code path NestJS's
 * request pipeline would — no HTTP, no GraphQL layer, no database. It complements
 * `supplier-document-tenant-scoping.e2e-spec.ts`, which proves the same guarantees over the real
 * transport; it does not replace it.
 *
 * Every assertion inspects the constraint the transport hands to the handler, never merely that a
 * mock was called. Pattern: `business-partner-portal-partner-contact-tenant-isolation.spec.ts`.
 */

import { BusinessPartnerPortalFindByIdSupplierDocumentTenantController } from '@api/business-partner-portal/supplier-document/controllers/business-partner-portal-find-by-id-supplier-document-tenant.controller.js';
import { BusinessPartnerPortalPaginateSupplierDocumentTenantController } from '@api/business-partner-portal/supplier-document/controllers/business-partner-portal-paginate-supplier-document-tenant.controller.js';
import { IamAccount } from '@api/graphql.js';
import {
  BusinessPartnerPortalFindByIdSupplierDocumentTenantHandler,
  BusinessPartnerPortalPaginateSupplierDocumentTenantHandler,
} from '@app/business-partner-portal/supplier-document/index.js';
import { AuthenticationJwtGuard, AuthorizationPermissionsGuard } from '@aurora/modules/index.js';
import { Test } from '@nestjs/testing';

import { BusinessPartnerPortalFindByIdSupplierDocumentTenantResolver } from './business-partner-portal-find-by-id-supplier-document-tenant.resolver.js';
import { BusinessPartnerPortalPaginateSupplierDocumentTenantResolver } from './business-partner-portal-paginate-supplier-document-tenant.resolver.js';

// `dTenants` is a runtime property the auth layer adds to the account; it is not part of the
// GraphQL `IamAccount` type, so it is merged onto a single-cast base instead of double-casting.
const scopedAccount = (dTenants: string[]): IamAccount =>
  Object.assign({} as IamAccount, { dTenants });

const handlerMock = () => ({ main: vi.fn().mockResolvedValue(undefined) });

interface ReadUnderTest {
  name: string;
  // Invokes the decorated transport method with the account and the caller's constraint; the
  // resolved value is the constraint the handler received (always the third handler argument).
  invoke: (account: IamAccount, callerConstraint?: object) => Promise<unknown>;
  handler: ReturnType<typeof handlerMock>;
}

async function buildReads(): Promise<ReadUnderTest[]> {
  const paginateHandler = handlerMock();
  const findByIdHandler = handlerMock();

  const moduleRef = await Test.createTestingModule({
    controllers: [
      BusinessPartnerPortalPaginateSupplierDocumentTenantController,
      BusinessPartnerPortalFindByIdSupplierDocumentTenantController,
    ],
    providers: [
      BusinessPartnerPortalPaginateSupplierDocumentTenantResolver,
      BusinessPartnerPortalFindByIdSupplierDocumentTenantResolver,
      {
        provide: BusinessPartnerPortalPaginateSupplierDocumentTenantHandler,
        useValue: paginateHandler,
      },
      {
        provide: BusinessPartnerPortalFindByIdSupplierDocumentTenantHandler,
        useValue: findByIdHandler,
      },
    ],
  })
    // The controllers carry `@Auth`; a direct method call never runs its guards, but Nest still
    // has to be able to instantiate them.
    .overrideGuard(AuthenticationJwtGuard)
    .useValue({ canActivate: () => true })
    .overrideGuard(AuthorizationPermissionsGuard)
    .useValue({ canActivate: () => true })
    .compile();

  const paginateResolver = moduleRef.get(
    BusinessPartnerPortalPaginateSupplierDocumentTenantResolver,
  );
  const findByIdResolver = moduleRef.get(
    BusinessPartnerPortalFindByIdSupplierDocumentTenantResolver,
  );
  const paginateController = moduleRef.get(
    BusinessPartnerPortalPaginateSupplierDocumentTenantController,
  );
  const findByIdController = moduleRef.get(
    BusinessPartnerPortalFindByIdSupplierDocumentTenantController,
  );

  return [
    {
      name: 'tenant/paginate (GraphQL resolver)',
      invoke: (account, constraint) => paginateResolver.main(account, undefined, constraint, 'UTC'),
      handler: paginateHandler,
    },
    {
      name: 'tenant/paginate (REST controller)',
      invoke: (account, constraint) =>
        paginateController.main(account, undefined, constraint, 'UTC'),
      handler: paginateHandler,
    },
    {
      name: 'tenant/find-by-id (GraphQL resolver)',
      invoke: (account, constraint) => findByIdResolver.main(account, 'doc-1', constraint, 'UTC'),
      handler: findByIdHandler,
    },
    {
      name: 'tenant/find-by-id (REST controller)',
      invoke: (account, constraint) => findByIdController.main(account, 'doc-1', constraint, 'UTC'),
      handler: findByIdHandler,
    },
  ];
}

describe('business-partner-portal/supplier-document — tenant read isolation (direct call)', () => {
  let reads: ReadUnderTest[];

  beforeEach(async () => {
    reads = await buildReads();
  });

  it.each([
    'tenant/paginate (GraphQL resolver)',
    'tenant/paginate (REST controller)',
    'tenant/find-by-id (GraphQL resolver)',
    'tenant/find-by-id (REST controller)',
  ])('%s — a read with no filter of its own is scoped to the caller dTenants', async (name) => {
    const read = reads.find((candidate) => candidate.name === name)!;
    const account = scopedAccount(['tenant-a']);

    await read.invoke(account);

    expect(read.handler.main).toHaveBeenCalledTimes(1);
    expect(read.handler.main.mock.calls[0][2]).toEqual({
      where: { tenantId: { in: ['tenant-a'] } },
    });
  });

  it.each([
    'tenant/paginate (GraphQL resolver)',
    'tenant/paginate (REST controller)',
    'tenant/find-by-id (GraphQL resolver)',
    'tenant/find-by-id (REST controller)',
  ])(
    '%s — a caller constraint is AND-combined with the tenant scope, never replaces it',
    async (name) => {
      const read = reads.find((candidate) => candidate.name === name)!;
      const account = scopedAccount(['tenant-a']);
      // The caller asks for another tenant: the server-composed predicate must still be present, so
      // the intersection of both is empty rather than tenant B's rows.
      const callerConstraint = { where: { tenantId: { eq: 'tenant-b' } } };

      await read.invoke(account, callerConstraint);

      expect(read.handler.main.mock.calls[0][2]).toEqual({
        where: { and: [callerConstraint.where, { tenantId: { in: ['tenant-a'] } }] },
      });
    },
  );

  it.each([
    'tenant/paginate (GraphQL resolver)',
    'tenant/paginate (REST controller)',
    'tenant/find-by-id (GraphQL resolver)',
    'tenant/find-by-id (REST controller)',
  ])(
    '%s — an empty dTenants matches nothing rather than everything (fail closed)',
    async (name) => {
      const read = reads.find((candidate) => candidate.name === name)!;
      const account = scopedAccount([]);

      await read.invoke(account);

      expect(read.handler.main.mock.calls[0][2]).toEqual({ where: { tenantId: { in: [] } } });
    },
  );
});
