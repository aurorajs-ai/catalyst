/**
 * Transport-level isolation spec for `business-partner`'s hand-applied tenant scoping.
 *
 * `@TenantConstraint` wraps `descriptor.value`, so calling a decorated controller or resolver method
 * directly exercises the exact code path NestJS's request pipeline would — no HTTP, no GraphQL
 * layer, no database. Every assertion inspects the STATEMENT the endpoint hands to its handler,
 * never merely that a mock was called.
 *
 * All EIGHT read endpoints are covered — four controllers and four resolvers — because the
 * declaration is hand-applied per file (the module's YAML stays `hasTenant: false`, see the note
 * beside that flag) and a file missed is a tenant boundary missing with no other signal.
 */

// The endpoints carry `@Auth`, which drags in `@aurora/modules/authentication` and transitively
// `jwks-rsa` (ESM ts-jest cannot transform). Mock the adapter before any import — same "Jest + @Auth
// ESM limitation" workaround the partner-contact isolation spec uses.
jest.mock(
  '@aurora/modules/authentication/infrastructure/strategies/aurora-hub/aurora-hub-consumer.adapter',
  () => ({
    AuroraHubConsumerAdapter: class AuroraHubConsumerAdapterMock {
      getPassportOptions() {
        return { jwtFromRequest: () => null, secretOrKey: 'mock' };
      }
      validate(): Promise<Record<string, never>> {
        return Promise.resolve({});
      }
    },
  }),
);

import { IamAccount, IamAccountTypeEnum } from '@api/graphql';
import {
  BusinessPartnerPortalFindBusinessPartnerByIdHandler,
  BusinessPartnerPortalFindBusinessPartnerHandler,
  BusinessPartnerPortalGetBusinessPartnersHandler,
  BusinessPartnerPortalPaginateBusinessPartnersHandler,
} from '@app/business-partner-portal/business-partner';
import { QueryStatement } from '@aurorajs.dev/core-back';
import { Test, TestingModule } from '@nestjs/testing';

import { BusinessPartnerPortalFindBusinessPartnerByIdController } from './controllers/business-partner-portal-find-business-partner-by-id.controller';
import { BusinessPartnerPortalFindBusinessPartnerController } from './controllers/business-partner-portal-find-business-partner.controller';
import { BusinessPartnerPortalGetBusinessPartnersController } from './controllers/business-partner-portal-get-business-partners.controller';
import { BusinessPartnerPortalPaginateBusinessPartnersController } from './controllers/business-partner-portal-paginate-business-partners.controller';
import { BusinessPartnerPortalFindBusinessPartnerByIdResolver } from './resolvers/business-partner-portal-find-business-partner-by-id.resolver';
import { BusinessPartnerPortalFindBusinessPartnerResolver } from './resolvers/business-partner-portal-find-business-partner.resolver';
import { BusinessPartnerPortalGetBusinessPartnersResolver } from './resolvers/business-partner-portal-get-business-partners.resolver';
import { BusinessPartnerPortalPaginateBusinessPartnersResolver } from './resolvers/business-partner-portal-paginate-business-partners.resolver';

const scopedAccount = (dTenants: string[]): IamAccount => ({
  id: 'account-1',
  rowId: 1,
  type: IamAccountTypeEnum.USER,
  username: 'tester',
  isActive: true,
  clientId: 'client-1',
  dApplicationCodes: [],
  dPermissions: { all: [] },
  dTenants,
  hasAddChildTenants: false,
});

const scopedRoot = (dTenants: string[]) => ({ tenantId: { in: dTenants } });
const scopedContacts = (dTenants: string[]) => ({
  contacts: { where: { tenantId: { in: dTenants } } },
});

describe('business-partner-portal/business-partner — tenant isolation (direct endpoint call)', () => {
  const getHandler = { main: jest.fn().mockResolvedValue([]) };
  const findHandler = { main: jest.fn().mockResolvedValue({}) };
  const findByIdHandler = { main: jest.fn().mockResolvedValue({}) };
  const paginateHandler = { main: jest.fn().mockResolvedValue({}) };

  let moduleRef: TestingModule;

  beforeEach(async () => {
    jest.clearAllMocks();

    moduleRef = await Test.createTestingModule({
      controllers: [
        BusinessPartnerPortalGetBusinessPartnersController,
        BusinessPartnerPortalFindBusinessPartnerController,
        BusinessPartnerPortalFindBusinessPartnerByIdController,
        BusinessPartnerPortalPaginateBusinessPartnersController,
      ],
      providers: [
        BusinessPartnerPortalGetBusinessPartnersResolver,
        BusinessPartnerPortalFindBusinessPartnerResolver,
        BusinessPartnerPortalFindBusinessPartnerByIdResolver,
        BusinessPartnerPortalPaginateBusinessPartnersResolver,
        { provide: BusinessPartnerPortalGetBusinessPartnersHandler, useValue: getHandler },
        { provide: BusinessPartnerPortalFindBusinessPartnerHandler, useValue: findHandler },
        { provide: BusinessPartnerPortalFindBusinessPartnerByIdHandler, useValue: findByIdHandler },
        {
          provide: BusinessPartnerPortalPaginateBusinessPartnersHandler,
          useValue: paginateHandler,
        },
      ],
    }).compile();
  });

  /**
   * The six endpoints whose signature is `main(account, queryStatement, constraint, timezone)`.
   * Each entry invokes ONE endpoint and returns the constraint its handler received.
   */
  const queryShapedEndpoints: Array<
    [string, (account: IamAccount, queryStatement?: QueryStatement) => Promise<QueryStatement>]
  > = [
    [
      'GetBusinessPartnersController',
      async (account, queryStatement) => {
        await moduleRef
          .get(BusinessPartnerPortalGetBusinessPartnersController)
          .main(account, queryStatement, undefined, undefined);
        return getHandler.main.mock.calls[0][2];
      },
    ],
    [
      'GetBusinessPartnersResolver',
      async (account, queryStatement) => {
        await moduleRef
          .get(BusinessPartnerPortalGetBusinessPartnersResolver)
          .main(account, queryStatement, undefined, undefined);
        return getHandler.main.mock.calls[0][2];
      },
    ],
    [
      'FindBusinessPartnerController',
      async (account, queryStatement) => {
        await moduleRef
          .get(BusinessPartnerPortalFindBusinessPartnerController)
          .main(account, queryStatement, undefined, undefined);
        return findHandler.main.mock.calls[0][2];
      },
    ],
    [
      'FindBusinessPartnerResolver',
      async (account, queryStatement) => {
        await moduleRef
          .get(BusinessPartnerPortalFindBusinessPartnerResolver)
          .main(account, queryStatement, undefined, undefined);
        return findHandler.main.mock.calls[0][2];
      },
    ],
    [
      'PaginateBusinessPartnersController',
      async (account, queryStatement) => {
        await moduleRef
          .get(BusinessPartnerPortalPaginateBusinessPartnersController)
          .main(account, queryStatement, undefined, undefined);
        return paginateHandler.main.mock.calls[0][2];
      },
    ],
    [
      'PaginateBusinessPartnersResolver',
      async (account, queryStatement) => {
        await moduleRef
          .get(BusinessPartnerPortalPaginateBusinessPartnersResolver)
          .main(account, queryStatement, undefined, undefined);
        return paginateHandler.main.mock.calls[0][2];
      },
    ],
  ];

  /**
   * The two by-id endpoints: `main(account, id, constraint, timezone)`. They carry no query
   * statement, so the constraint is the caller's only channel for requesting `contacts`.
   */
  const byIdEndpoints: Array<
    [string, (account: IamAccount, constraint?: QueryStatement) => Promise<QueryStatement>]
  > = [
    [
      'FindBusinessPartnerByIdController',
      async (account, constraint) => {
        await moduleRef
          .get(BusinessPartnerPortalFindBusinessPartnerByIdController)
          .main(account, 'partner-1', constraint, undefined);
        return findByIdHandler.main.mock.calls[0][2];
      },
    ],
    [
      'FindBusinessPartnerByIdResolver',
      async (account, constraint) => {
        await moduleRef
          .get(BusinessPartnerPortalFindBusinessPartnerByIdResolver)
          .main(account, 'partner-1', constraint, undefined);
        return findByIdHandler.main.mock.calls[0][2];
      },
    ],
  ];

  describe.each(queryShapedEndpoints)('%s', (_name, callEndpoint) => {
    it('scopes the root rows to the caller tenants', async () => {
      const account = scopedAccount(['tenant-a']);

      const constraint = await callEndpoint(account, undefined);

      expect(constraint).toEqual({ where: scopedRoot(['tenant-a']) });
    });

    it('scopes the contacts relation as well, once the caller requests it', async () => {
      const account = scopedAccount(['tenant-a']);

      const constraint = await callEndpoint(account, { relations: { contacts: true } });

      expect(constraint).toEqual({
        where: scopedRoot(['tenant-a']),
        relations: scopedContacts(['tenant-a']),
      });
    });
  });

  describe.each(byIdEndpoints)('%s', (_name, callEndpoint) => {
    it('scopes the root row to the caller tenants', async () => {
      const account = scopedAccount(['tenant-a']);

      const constraint = await callEndpoint(account, undefined);

      expect(constraint).toEqual({ where: scopedRoot(['tenant-a']) });
    });

    it('scopes the contacts relation requested through the constraint', async () => {
      const account = scopedAccount(['tenant-a']);

      const constraint = await callEndpoint(account, { relations: { contacts: true } });

      expect(constraint).toEqual({
        where: scopedRoot(['tenant-a']),
        relations: scopedContacts(['tenant-a']),
      });
    });
  });

  it('leaves the response shape alone when the caller does not request contacts', async () => {
    const account = scopedAccount(['tenant-a']);

    await moduleRef
      .get(BusinessPartnerPortalGetBusinessPartnersResolver)
      .main(account, { relations: { paymentCollectionModes: true } }, undefined, undefined);

    // No `relations` key at all: the scoping never adds an eager load nobody asked for.
    expect(getHandler.main.mock.calls[0][2]).toEqual({ where: scopedRoot(['tenant-a']) });
  });

  it('keeps a caller disjunction on contacts inside the tenant conjunction', async () => {
    const account = scopedAccount(['tenant-a']);
    // The merge-by-index leak this guards: a naive deep merge would splice the server's operands
    // into the caller's `or` array, leaving one branch free of the tenant predicate.
    const disjunction = { or: [{ isActive: { eq: true } }, { isActive: { eq: false } }] };

    await moduleRef
      .get(BusinessPartnerPortalGetBusinessPartnersResolver)
      .main(account, { relations: { contacts: { where: disjunction } } }, undefined, undefined);

    expect(getHandler.main.mock.calls[0][2]).toEqual({
      where: scopedRoot(['tenant-a']),
      relations: {
        contacts: { where: { and: [disjunction, { tenantId: { in: ['tenant-a'] } }] } },
      },
    });
  });

  it('fails closed on both levels when the caller tenant scope is empty', async () => {
    const account = scopedAccount([]);

    await moduleRef
      .get(BusinessPartnerPortalGetBusinessPartnersResolver)
      .main(account, { relations: { contacts: true } }, undefined, undefined);

    expect(getHandler.main.mock.calls[0][2]).toEqual({
      where: scopedRoot([]),
      relations: scopedContacts([]),
    });
  });
});
