/**
 * TDD spec — HubFindAppHandler: include/relations-stripping security fix (ITEM 2).
 *
 * Security context (F3 security review, S2 LOW — defense in depth):
 *   HubGetAppsHandler already strips `include` (legacy Sequelize) and `relations`
 *   (Aurora Query DSL) via the shared hubSanitizeEagerLoads() helper so a client
 *   can never eager-load OAuthApplication through the launchpad list read.
 *   HubFindAppHandler is another hub/app read path and must apply the SAME strip
 *   uniformly, or a client could eager-load through this path instead.
 *
 * ESM cascade workaround — same jest.mock pattern as hub-get-apps.handler.spec.ts.
 */

jest.mock('@api/graphql', () => ({}));
jest.mock('@app/hub/app/application/find/hub-find-app.service', () => ({
  HubFindAppService: class HubFindAppService {},
}));
jest.mock('@app/hub/app/domain', () => ({}));
jest.mock('@app/hub/app/shared', () => ({
  hubAssertNoAccountsReference: jest.requireActual(
    '@app/hub/app/shared/functions/hub-assert-no-accounts-reference.function',
  ).hubAssertNoAccountsReference,
  hubSanitizeEagerLoads: jest.requireActual(
    '@app/hub/app/shared/functions/hub-sanitize-eager-loads.function',
  ).hubSanitizeEagerLoads,
}));
jest.mock('@aurorajs.dev/core-back', () => ({
  Format: () => (_t: unknown, _k: unknown, d: unknown) => d,
  HandlerMeta: class {},
  QueryStatement: class QueryStatement {},
  // The real DSL constants hubAssertNoAccountsReference walks with — re-exported, not copied.
  DEFAULT_MAX_DEPTH: jest.requireActual('@aurorajs.dev/core-back').DEFAULT_MAX_DEPTH,
  LOGICAL_OPERATOR: jest.requireActual('@aurorajs.dev/core-back').LOGICAL_OPERATOR,
}));

import { HubFindAppService } from '@app/hub/app/application/find/hub-find-app.service';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { HubFindAppHandler } from './hub-find-app.handler';

const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

describe('HubFindAppHandler — include/relations-stripping security fix (ITEM 2)', () => {
  let handler: HubFindAppHandler;
  const findService = { main: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    findService.main.mockResolvedValue({ id: '1', code: 'myapp' });

    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [HubFindAppHandler, { provide: HubFindAppService, useValue: findService }],
    }).compile();

    handler = moduleRef.get(HubFindAppHandler);
  });

  it('(sec-1) strips `include` from constraint before calling the service', async () => {
    await handler.main(
      undefined,
      { include: [{ association: 'application' }] } as never,
      handlerMeta,
    );

    const [, receivedConstraint] = findService.main.mock.calls[0];
    expect(receivedConstraint).not.toHaveProperty('include');
  });

  it('(sec-2) strips `include` from queryStatement before calling the service', async () => {
    await handler.main(
      { include: [{ association: 'application' }] } as never,
      undefined,
      handlerMeta,
    );

    const [receivedQuery] = findService.main.mock.calls[0];
    expect(receivedQuery).not.toHaveProperty('include');
  });

  it('(sec-3) strips DSL `relations` from constraint before calling the service', async () => {
    await handler.main(undefined, { relations: { application: true } } as never, handlerMeta);

    const [, receivedConstraint] = findService.main.mock.calls[0];
    expect(receivedConstraint).not.toHaveProperty('relations');
  });

  it('(sec-4) strips DSL `relations` from queryStatement before calling the service', async () => {
    await handler.main({ relations: { application: true } } as never, undefined, handlerMeta);

    const [receivedQuery] = findService.main.mock.calls[0];
    expect(receivedQuery).not.toHaveProperty('relations');
  });

  it('(pres-1) preserves `where` after stripping include', async () => {
    await handler.main(
      undefined,
      { where: { isActive: { eq: true } }, include: [{ association: 'application' }] } as never,
      handlerMeta,
    );

    const [, receivedConstraint] = findService.main.mock.calls[0];
    expect(receivedConstraint).toMatchObject({ where: { isActive: { eq: true } } });
  });

  it('(pres-2) passes undefined through unmodified when no statements are provided', async () => {
    await handler.main(undefined, undefined, handlerMeta);

    const [receivedQuery, receivedConstraint] = findService.main.mock.calls[0];
    expect(receivedQuery).toBeUndefined();
    expect(receivedConstraint).toBeUndefined();
  });

  it('returns the found app', async () => {
    const result = await handler.main(undefined, undefined, handlerMeta);
    expect(result).toEqual({ id: '1', code: 'myapp' });
  });

  it('throws NotFoundException when no app is found', async () => {
    findService.main.mockResolvedValue(null);
    await expect(handler.main(undefined, undefined, handlerMeta)).rejects.toThrow(
      NotFoundException,
    );
  });

  // ── Security (close-hub-accounts-query-oracle): a reference to `accounts` is an
  //    EXISTS oracle over IamAccount — rejected with a 403 before the service runs. ──

  it('(oracle-1) rejects an accounts reference in queryStatement with 403 and never calls the service', async () => {
    const rejection = await handler
      .main(
        { where: { or: [{ accounts: { user: { name: { eq: 'Jane' } } } }] } },
        undefined,
        handlerMeta,
      )
      .catch((error: unknown) => error);

    expect(rejection).toBeInstanceOf(ForbiddenException);
    expect((rejection as ForbiddenException).getResponse()).toMatchObject({
      statusCode: 403,
      params: { path: 'accounts.user.name', aggregate: 'HubApp' },
    });
    expect(findService.main).not.toHaveBeenCalled();
  });

  it('(oracle-2) rejects an accounts reference in constraint with 403 and never calls the service', async () => {
    const rejection = await handler
      .main(
        { where: { isActive: { eq: true } } },
        { where: { accounts: {} } } as never,
        handlerMeta,
      )
      .catch((error: unknown) => error);

    expect(rejection).toBeInstanceOf(ForbiddenException);
    expect((rejection as ForbiddenException).getResponse()).toMatchObject({
      statusCode: 403,
      params: { path: 'accounts', aggregate: 'HubApp' },
    });
    expect(findService.main).not.toHaveBeenCalled();
  });
});
