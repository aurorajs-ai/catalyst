/**
 * TDD spec — HubFindAppByIdHandler: include/relations-stripping security fix (ITEM 2).
 *
 * Security context (F3 security review, S2 LOW — defense in depth):
 *   HubGetAppsHandler already strips `include` (legacy Sequelize) and `relations`
 *   (Aurora Query DSL) via the shared hubSanitizeEagerLoads() helper so a client
 *   can never eager-load OAuthApplication through the launchpad list read.
 *   HubFindAppByIdHandler is another hub/app read path and must apply the SAME
 *   strip to its `constraint` argument uniformly.
 *
 * ESM cascade workaround — same jest.mock pattern as hub-get-apps.handler.spec.ts.
 */

jest.mock('@api/graphql', () => ({}));
jest.mock('@app/hub/app/application/find/hub-find-app-by-id.service', () => ({
  HubFindAppByIdService: class HubFindAppByIdService {},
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

import { HubFindAppByIdService } from '@app/hub/app/application/find/hub-find-app-by-id.service';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { HubFindAppByIdHandler } from './hub-find-app-by-id.handler';

const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

describe('HubFindAppByIdHandler — include/relations-stripping security fix (ITEM 2)', () => {
  let handler: HubFindAppByIdHandler;
  const findByIdService = { main: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    findByIdService.main.mockResolvedValue({ id: '1', code: 'myapp' });

    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        HubFindAppByIdHandler,
        { provide: HubFindAppByIdService, useValue: findByIdService },
      ],
    }).compile();

    handler = moduleRef.get(HubFindAppByIdHandler);
  });

  it('(sec-1) strips `include` from constraint before calling the service', async () => {
    await handler.main('1', { include: [{ association: 'application' }] } as never, handlerMeta);

    const [, receivedConstraint] = findByIdService.main.mock.calls[0];
    expect(receivedConstraint).not.toHaveProperty('include');
  });

  it('(sec-2) strips DSL `relations` from constraint before calling the service', async () => {
    await handler.main('1', { relations: { application: true } } as never, handlerMeta);

    const [, receivedConstraint] = findByIdService.main.mock.calls[0];
    expect(receivedConstraint).not.toHaveProperty('relations');
  });

  it('(pres-1) preserves `where` after stripping include', async () => {
    await handler.main(
      '1',
      { where: { isActive: { eq: true } }, include: [{ association: 'application' }] } as never,
      handlerMeta,
    );

    const [, receivedConstraint] = findByIdService.main.mock.calls[0];
    expect(receivedConstraint).toMatchObject({ where: { isActive: { eq: true } } });
  });

  it('(pres-2) passes id through untouched and constraint undefined when absent', async () => {
    await handler.main('1', undefined, handlerMeta);

    const [receivedId, receivedConstraint] = findByIdService.main.mock.calls[0];
    expect(receivedId).toBe('1');
    expect(receivedConstraint).toBeUndefined();
  });

  it('returns the found app', async () => {
    const result = await handler.main('1', undefined, handlerMeta);
    expect(result).toEqual({ id: '1', code: 'myapp' });
  });

  it('throws NotFoundException when no app is found', async () => {
    findByIdService.main.mockResolvedValue(null);
    await expect(handler.main('missing', undefined, handlerMeta)).rejects.toThrow(
      NotFoundException,
    );
  });

  // ── Security (close-hub-accounts-query-oracle): a reference to `accounts` is an
  //    EXISTS oracle over IamAccount — rejected with a 403 before the service runs. ──

  it('(oracle-1) rejects an accounts reference in constraint with 403 and never calls the service', async () => {
    const rejection = await handler
      .main('1', { where: { 'accounts.email': { eq: 'user@example.test' } } }, handlerMeta)
      .catch((error: unknown) => error);

    expect(rejection).toBeInstanceOf(ForbiddenException);
    expect((rejection as ForbiddenException).getResponse()).toMatchObject({
      statusCode: 403,
      params: { path: 'accounts.email', aggregate: 'HubApp' },
    });
    expect(findByIdService.main).not.toHaveBeenCalled();
  });
});
