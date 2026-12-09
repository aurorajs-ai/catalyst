/**
 * TDD spec — HubGetAppsHandler: include-stripping security fix.
 *
 * Security context:
 *   hubGetApps is gated by hub.launchpad.access (public launchpad read).
 *   The handler forwards queryStatement + constraint to HubGetAppsService, which
 *   passes them straight into the repository's get() call.  The repository honors
 *   `constraint.include` for eager-loading relations.  OAuthApplication carries a
 *   plaintext `secret` column — a client that sends
 *     constraint: { include: [{ association: 'application' }] }
 *   would receive the OAuthApplication record, including the secret.
 *
 * Fix: the handler MUST strip `include` from BOTH queryStatement and constraint
 * before calling the service.  `where` / `order` / `limit` / `offset` are
 * legitimate filters and MUST be preserved.
 *
 * Dependency-isolation mocking — same vi.mock pattern as hub-create-app.handler.spec.ts:
 *   @api/graphql, @app/hub/app, @app/hub/app/domain, @aurorajs.dev/core-back
 *   all pull in a heavy dependency graph; we replace them with no-op shims.
 *   @Format is shimmed to a no-op so the handler's return value is not transformed;
 *   the tests assert on service call arguments, not on formatted output.
 */

vi.mock('@api/graphql.js', () => ({}));
// The handler deep-imports its service (cycle-proofing — see the handler's
// import comment), so the DEEP path carries the canonical stub class; the
// barrel mock ALIASES it (same class identity) because the spec's DI provider
// references the class via the barrel — two distinct classes would break
// Nest's paramtype-token matching ("can't resolve dependencies").
vi.mock('@app/hub/app/application/get/hub-get-apps.service.js', () => ({
  HubGetAppsService: class HubGetAppsService {},
}));
vi.mock('@app/hub/app/index.js', async () => {
  const mod = await vi.importMock<
    typeof import('@app/hub/app/application/get/hub-get-apps.service.js')
  >('@app/hub/app/application/get/hub-get-apps.service.js');
  return { HubGetAppsService: mod.HubGetAppsService };
});
// Vitest's ESM-backed mocking is stricter than Jest's CJS interop: accessing an export the
// factory did not return THROWS ("No X export is defined on the mock") instead of silently
// yielding undefined. The handler's `@Format(HubAppFieldSchema)` decorator reads HubAppFieldSchema
// from this same module, so the factory must spread the real module and override only the target.
vi.mock('@app/hub/app/domain/index.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@app/hub/app/domain/index.js')>();
  return {
    ...actual,
    hubAppAccessPermissionName: (code: string) => `hub.app.${code}.access`,
  };
});
vi.mock('@aurorajs.dev/core-back', async () => {
  const actual =
    await vi.importActual<typeof import('@aurorajs.dev/core-back')>('@aurorajs.dev/core-back');
  return {
    Format: () => (_t: unknown, _k: unknown, d: unknown) => d,
    HandlerMeta: class {},
    QueryStatement: class QueryStatement {},
    // The real DSL constants hubAssertNoAccountsReference walks with — re-exported, not copied.
    DEFAULT_MAX_DEPTH: actual.DEFAULT_MAX_DEPTH,
    LOGICAL_OPERATOR: actual.LOGICAL_OPERATOR,
  };
});

import { HubGetAppsService } from '@app/hub/app/index.js';
import { ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { HubGetAppsHandler } from './hub-get-apps.handler.js';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------

describe('HubGetAppsHandler — include-stripping security fix', () => {
  let handler: HubGetAppsHandler;
  const getService = { main: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    getService.main.mockResolvedValue([]);

    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [HubGetAppsHandler, { provide: HubGetAppsService, useValue: getService }],
    }).compile();

    handler = moduleRef.get(HubGetAppsHandler);
  });

  // ── Security: include must be stripped ───────────────────────────────────

  it('(sec-1) strips `include` from constraint before calling the service', async () => {
    await handler.main(
      undefined,
      { include: [{ association: 'application' }] } as never,
      handlerMeta,
    );

    const [, receivedConstraint] = getService.main.mock.calls[0];
    expect(receivedConstraint).not.toHaveProperty('include');
  });

  it('(sec-2) strips `include` from queryStatement before calling the service', async () => {
    await handler.main(
      { include: [{ association: 'application' }] } as never,
      undefined,
      handlerMeta,
    );

    const [receivedQuery] = getService.main.mock.calls[0];
    expect(receivedQuery).not.toHaveProperty('include');
  });

  it('(sec-3) strips `include` from BOTH queryStatement and constraint simultaneously', async () => {
    await handler.main(
      { include: [{ association: 'someRelation' }] } as never,
      { include: [{ association: 'application' }] } as never,
      handlerMeta,
    );

    const [receivedQuery, receivedConstraint] = getService.main.mock.calls[0];
    expect(receivedQuery).not.toHaveProperty('include');
    expect(receivedConstraint).not.toHaveProperty('include');
  });

  // ── Security (Drizzle port): the DSL `relations` block is the new eager-load
  //    vector — a client-supplied `relations: { application: true }` would load
  //    OAuthApplication rows (secret column) exactly like the old `include` did.
  //    BR-HUB-APP-016: the launchpad read must never eager-load the application. ──

  it('(sec-4) strips DSL `relations` from constraint before calling the service', async () => {
    await handler.main(undefined, { relations: { application: true } } as never, handlerMeta);

    const [, receivedConstraint] = getService.main.mock.calls[0];
    expect(receivedConstraint).not.toHaveProperty('relations');
  });

  it('(sec-5) strips DSL `relations` from queryStatement before calling the service', async () => {
    await handler.main({ relations: { application: true } } as never, undefined, handlerMeta);

    const [receivedQuery] = getService.main.mock.calls[0];
    expect(receivedQuery).not.toHaveProperty('relations');
  });

  it('(sec-6) strips BOTH `include` (legacy) and `relations` (DSL) simultaneously', async () => {
    await handler.main(
      { include: [{ association: 'x' }], relations: { application: true } } as never,
      { relations: { application: true }, where: { isActive: { eq: true } } } as never,
      handlerMeta,
    );

    const [receivedQuery, receivedConstraint] = getService.main.mock.calls[0];
    expect(receivedQuery).not.toHaveProperty('include');
    expect(receivedQuery).not.toHaveProperty('relations');
    expect(receivedConstraint).not.toHaveProperty('relations');
    expect(receivedConstraint).toMatchObject({ where: { isActive: { eq: true } } });
  });

  // ── Preservation: legitimate filters must survive sanitization ────────────

  it('(pres-1) preserves `where` in constraint after stripping include', async () => {
    const constraint = {
      where: { isActive: { eq: true } },
      include: [{ association: 'application' }],
    } as never;

    await handler.main(undefined, constraint, handlerMeta);

    const [, receivedConstraint] = getService.main.mock.calls[0];
    expect(receivedConstraint).toMatchObject({ where: { isActive: { eq: true } } });
  });

  it('(pres-2) preserves `where` in queryStatement after stripping include', async () => {
    const queryStatement = {
      where: { name: { like: '%portal%' } },
      include: [{ association: 'someOther' }],
    } as never;

    await handler.main(queryStatement, undefined, handlerMeta);

    const [receivedQuery] = getService.main.mock.calls[0];
    expect(receivedQuery).toMatchObject({ where: { name: { like: '%portal%' } } });
  });

  it('(pres-3) preserves `limit` and `offset` in queryStatement', async () => {
    const queryStatement = {
      limit: 10,
      offset: 20,
      include: [{ association: 'other' }],
    } as never;

    await handler.main(queryStatement, undefined, handlerMeta);

    const [receivedQuery] = getService.main.mock.calls[0];
    expect(receivedQuery).toMatchObject({ limit: 10, offset: 20 });
    expect(receivedQuery).not.toHaveProperty('include');
  });

  it('(pres-4) passes undefined through unmodified when no statements are provided', async () => {
    await handler.main(undefined, undefined, handlerMeta);

    const [receivedQuery, receivedConstraint] = getService.main.mock.calls[0];
    expect(receivedQuery).toBeUndefined();
    expect(receivedConstraint).toBeUndefined();
  });

  it('(pres-5) passes statements unchanged when they carry no include', async () => {
    const queryStatement = { where: { isActive: { eq: true } }, limit: 5 };
    const constraint = { where: { deletedAt: null } };

    await handler.main(queryStatement, constraint, handlerMeta);

    const [receivedQuery, receivedConstraint] = getService.main.mock.calls[0];
    expect(receivedQuery).toEqual(queryStatement);
    expect(receivedConstraint).toEqual(constraint);
  });

  // ── Security (close-hub-accounts-query-oracle): a `where` on `accounts` is an
  //    EXISTS oracle over IamAccount for every launchpad caller — rejected with a
  //    403 before the service runs, on BOTH statement arguments. ────────────────

  it('(oracle-1) rejects an accounts reference in queryStatement with 403 and never calls the service', async () => {
    const rejection = await handler
      .main({ where: { accounts: { email: { iLike: '%@example.test' } } } }, undefined, handlerMeta)
      .catch((error: unknown) => error);

    expect(rejection).toBeInstanceOf(ForbiddenException);
    expect((rejection as ForbiddenException).getResponse()).toMatchObject({
      statusCode: 403,
      params: { path: 'accounts.email', aggregate: 'HubApp' },
    });
    expect(getService.main).not.toHaveBeenCalled();
  });

  it('(oracle-2) rejects an accounts reference in constraint with 403 and never calls the service', async () => {
    const rejection = await handler
      .main(
        { where: { isActive: { eq: true } } },
        { order: [{ field: 'accounts.username', dir: 'asc' }] },
        handlerMeta,
      )
      .catch((error: unknown) => error);

    expect(rejection).toBeInstanceOf(ForbiddenException);
    expect((rejection as ForbiddenException).getResponse()).toMatchObject({
      statusCode: 403,
      params: { path: 'accounts.username', aggregate: 'HubApp' },
    });
    expect(getService.main).not.toHaveBeenCalled();
  });
});

// ─── Launchpad filter (H2.5 task 5, design D5) ───────────────────────────────

describe('HubGetAppsHandler — per-app permission launchpad filter', () => {
  let handler: HubGetAppsHandler;
  const getService = { main: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();

    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [HubGetAppsHandler, { provide: HubGetAppsService, useValue: getService }],
    }).compile();

    handler = moduleRef.get(HubGetAppsHandler);
  });

  it('(filter-1) returns only apps whose hub.app.<code>.access is present in currentAccount.dPermissions.all', async () => {
    const apps = [
      { id: '1', code: 'myapp', name: 'My App' },
      { id: '2', code: 'otherapp', name: 'Other App' },
      { id: '3', code: 'noaccess', name: 'No Access App' },
    ];
    getService.main.mockResolvedValue(apps);

    const currentAccount = {
      dPermissions: {
        all: ['hub.app.myapp.access', 'hub.app.otherapp.access', 'hub.launchpad.access'],
      },
    };

    const result = await handler.main(undefined, undefined, handlerMeta, currentAccount);

    expect(result).toHaveLength(2);
    expect(result.map((a: any) => a.code)).toEqual(expect.arrayContaining(['myapp', 'otherapp']));
    expect(result.map((a: any) => a.code)).not.toContain('noaccess');
  });

  it('(filter-2) returns an empty array when no apps match the current account permissions (new format)', async () => {
    const apps = [
      { id: '1', code: 'appA', name: 'App A' },
      { id: '2', code: 'appB', name: 'App B' },
    ];
    getService.main.mockResolvedValue(apps);

    const currentAccount = {
      dPermissions: { all: ['hub.launchpad.access'] },
    };

    const result = await handler.main(undefined, undefined, handlerMeta, currentAccount);

    expect(result).toHaveLength(0);
  });

  it('(filter-3) returns [] when currentAccount is not provided (fail-closed — FIX 5)', async () => {
    const apps = [
      { id: '1', code: 'appA', name: 'App A' },
      { id: '2', code: 'appB', name: 'App B' },
    ];
    getService.main.mockResolvedValue(apps);

    const result = await handler.main(undefined, undefined, handlerMeta, undefined);

    expect(result).toHaveLength(0);
  });

  it('(filter-4) returns [] when dPermissions is missing (fail-closed — FIX 5)', async () => {
    const apps = [{ id: '1', code: 'appA', name: 'App A' }];
    getService.main.mockResolvedValue(apps);

    const currentAccount = { dPermissions: undefined };

    const result = await handler.main(undefined, undefined, handlerMeta, currentAccount);

    expect(result).toHaveLength(0);
  });
  // @rule BR-HUB-APP-018 — a deactivated app disappears from the launchpad even when the
  // caller holds its access permission.
  it('(filter-5) omits an inactive app even when the caller holds its permission', async () => {
    getService.main.mockResolvedValue([
      { id: '1', code: 'activeapp', name: 'Active', isActive: true },
      { id: '2', code: 'inactiveapp', name: 'Inactive', isActive: false },
    ]);

    const currentAccount = {
      dPermissions: { all: ['hub.app.activeapp.access', 'hub.app.inactiveapp.access'] },
    };

    const result = await handler.main(undefined, undefined, handlerMeta, currentAccount);

    expect(result.map((a: any) => a.code)).toEqual(['activeapp']);
  });
});
