---
name: catalyst-backend-testing
description: >
  Starting-point conventions for writing tests in the Aurora Catalyst backend. Covers unit tests for
  handlers (write + read archetypes), the catalyst-specific decorator-fires-in-TestingModule gotcha
  (`@ApplySchema` / `@Format` / `@Sanitize` / `@EmitEvent` wrap `descriptor.value` and execute on
  every `handler.main()` call including inside `TestingModule`), dual-context guard tests that fake
  both REST and GraphQL `ExecutionContext`, e2e tests with `supertest` against REST and GraphQL, and
  the `dPermissions.all` seed pattern required for any `@Auth`-protected endpoint test. Trigger:
  writing any `.spec.ts` or `.e2e-spec.ts` in `backend/`; setting up `TestingModule`; faking
  `HandlerMeta` with `timezone`; mocking `EventEmitter2` because the
  handler uses `@EmitEvent`; composing a supertest request against a protected endpoint;
  understanding why `expect(result.password).toBeDefined()` fails on a read handler. Fires even when
  the user says only "write a test for this handler". Does NOT apply to testing upstream
  `@aurorajs.dev/core-back` decorators themselves (upstream concern) or to testing
  `catalyst-cli`-generated scaffolds (generator concern).
license: MIT
metadata:
  author: aurora
  version: '2.0'
---

## Runner

Vitest — `pnpm --filter aurora-back test` (`backend/vitest.config.ts`). Mock with `vi.mock` /
`vi.fn` / `vi.spyOn`; read the real module behind a mock with `vi.importActual` /
`vi.importMock`, both **async** (`await vi.importActual(...)`). `isolate: true` and
`restoreMocks: true` are set project-wide:
mocks reset automatically between tests, and a `vi.mock` in one file never leaks into another —
but that also means **never declare two `vi.mock` calls for the same specifier in one file**; the
second silently wins and the ordering is not obvious from the file.

The `TZ=Europe/Madrid` pin lives in `backend/test/vitest-setup.ts` (a `setupFiles` entry,
evaluated before any test file's top-level code runs), never inside a test body — a
`process.env.TZ = ...` assignment inside an `it()` never reaches V8's date cache in time and is
silently inert.

Every code example below is a real, passing suite in this repository, cited by path — copy its
shape rather than the archetype's name.

## Step 0 — Which archetype am I writing?

```
About to write a test?
  │
  ├── Does a similar `*.spec.ts` already exist next to a sibling handler/service/guard?
  │     → COPY its shape. This is the common case today (244 spec files under backend/src).
  │
  ├── Is this a pattern covered by one of this skill's anchors below?
  │     → Follow that anchor (write handler / read handler / guard / e2e / seed pattern).
  │
  └── Neither?
        → STOP and coordinate — you are about to establish a new convention, not follow one.
```

## Decorators Fire in TestingModule (Catalyst-specific)

This is the single most important section of this skill.

`@ApplySchema`, `@Format`, `@Sanitize`, and `@EmitEvent` from `@aurorajs.dev/core-back` are
`MethodDecorator`s that wrap `descriptor.value`. The shipped source is
`packages/core-back/src/modules/type-handlers/decorators/apply-schema.decorator.ts`, published as
`@aurorajs.dev/core-back/dist/modules/type-handlers/decorators/apply-schema.decorator.js`:

```typescript
export function ApplySchema(options: ApplySchemaOptions): MethodDecorator {
  const { schema, payloadIndex = 0, operation } = options;

  return applyDecorators(Format(schema), Sanitize({ schema, payloadIndex, operation }));
}
```

`ApplySchemaOptions` takes only this object shape, and `operation: 'create' | 'update'` is a
REQUIRED property — a spec file that hand-decorates a fake handler has to declare it too, or it
does not compile. `payloadIndex` stays optional and defaults to `0`.

The wrapping itself happens one level down, in `@Sanitize` (and symmetrically in `@Format`): it
replaces `descriptor.value` with a function that sanitizes `args[payloadIndex]` and then calls the
original method through `originalMethod.apply(this, args)`.

`applyDecorators` composes `@Format` + `@Sanitize`. Both wrap the method descriptor — they run on
**every** `handler.main(...)` invocation, including inside `TestingModule`. This has three concrete
consequences for tests:

1. **Sanitize runs on the payload first.** If the entity has a `type: 'password'` field, the
   `PasswordTypeHandler.sanitize` bcrypt-hashes the plaintext before `main()` begins. A test that
   does `handler.main({ password: 'hunter2' }, meta)` and asserts the service mock received
   `{ password: 'hunter2' }` will **fail** — the service receives the bcrypt hash.

2. **`@EmitEvent` requires `EventEmitter2` in providers.** The decorator reads `this.eventEmitter`
   and calls `emit(...)` after `main()` resolves. If `TestingModule` does not provide an
   `EventEmitter2` (even a mock one), the emit either throws or silently leaks to a real event bus
   depending on the environment.

3. **Format masks return values.** `@Format(FieldSchema)` runs on the handler's return value and
   strips fields the schema marks as masked (password returns `undefined`, auditing columns may be
   normalized). A test asserting `expect(result.password).toBeDefined()` on a read-handler return
   will **fail** — the format decorator already masked it.

Every anchor below accounts for these behaviors. If you stray from them, re-read this section
before writing the assertions.

## Unit Test — Write Handler

Real: `backend/src/@app/reporting/report-category/application/create/reporting-create-report-category.handler.spec.ts`.

```typescript
import { BadRequestException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';

import {
  ReportingCreateReportCategoryService,
  ReportingFindReportCategoryByIdService,
} from '@app/reporting/report-category/index.js';

import { ReportingCreateReportCategoryHandler } from './reporting-create-report-category.handler.js';

describe('ReportingCreateReportCategoryHandler — color validation (BR-REPORT-CATEGORY-001)', () => {
  let handler: ReportingCreateReportCategoryHandler;

  const createService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const eventEmitter = { emit: vi.fn() }; // MANDATORY — @EmitEvent reads this.eventEmitter

  const handlerMeta = { timezone: 'UTC' };

  beforeEach(async () => {
    vi.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        ReportingCreateReportCategoryHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: ReportingCreateReportCategoryService, useValue: createService },
        { provide: ReportingFindReportCategoryByIdService, useValue: findByIdService },
      ],
    }).compile();

    handler = moduleRef.get(ReportingCreateReportCategoryHandler);
  });

  it('accepts a valid hex color and delegates to createService', async () => {
    const id = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
    const payload = { id, name: 'Finance', color: '#f97316' };
    findByIdService.main.mockResolvedValue(payload);

    const result = await handler.main(payload, handlerMeta as any);

    expect(createService.main).toHaveBeenCalledWith(payload, handlerMeta);
    expect(result).toEqual(payload);
  });
});
```

**Note — password caveat.** If you port this shape to a handler whose `FieldSchema` declares
`type: 'password'` (an `IamCreateUserHandler`, for instance), `@Sanitize` runs `bcrypt.hashSync`
on the payload before the service call. The service mock will receive a hash, not the plaintext —
assert the shape instead of the exact value:

```typescript
expect(createService.main).toHaveBeenCalledWith(
  expect.objectContaining({ id: payload.id, password: expect.any(String) }),
  handlerMeta,
);
```

## Unit Test — Read Handler

Real: `backend/src/@app/hub/app/application/find/hub-find-app-by-id.handler.spec.ts`.

```typescript
import { HubFindAppByIdService } from '@app/hub/app/application/find/hub-find-app-by-id.service.js';
import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { HubFindAppByIdHandler } from './hub-find-app-by-id.handler.js';

const handlerMeta = { timezone: 'UTC' };

describe('HubFindAppByIdHandler', () => {
  let handler: HubFindAppByIdHandler;
  const findByIdService = { main: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    findByIdService.main.mockResolvedValue({ id: '1', code: 'myapp' });

    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        HubFindAppByIdHandler,
        { provide: HubFindAppByIdService, useValue: findByIdService },
      ],
    }).compile();

    handler = moduleRef.get(HubFindAppByIdHandler);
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
});
```

**Note — format caveat.** If the read handler's `FieldSchema` masks a field (e.g. a User entity's
`password`), the returned entity has `password === undefined`. Assert only on fields the schema
exposes; use `catalyst-field-schema`'s field catalog to know what is masked.

## Mocking a module barrel — `vi.mock` with `importOriginal` / `importActual`

Vitest's ESM-backed mocking is strict: accessing an export the factory did not return THROWS ("No X
export is defined on the mock") instead of silently yielding `undefined`. When the code under test
reads more than one export from a mocked module (a decorator plus a helper, for instance), spread
the real module and override only the target.

Real: `backend/src/@app/hub/app/application/get/hub-get-apps.handler.spec.ts`.

```typescript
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
    DEFAULT_MAX_DEPTH: actual.DEFAULT_MAX_DEPTH,
    LOGICAL_OPERATOR: actual.LOGICAL_OPERATOR,
  };
});
```

`importOriginal` (passed to the factory) and `vi.importActual` (called standalone, given the
specifier) do the same job — use whichever is already in scope.

## Mocking a Node built-in — `vi.hoisted`

`vi.mock` factories run before the file's own imports, so a factory that closes over a variable
declared in the same file throws a hoisting error. `vi.hoisted` lifts the variables it returns to
the very top, before `vi.mock` itself runs.

Real: `backend/src/@app/tools/procedure/shared/services/tools-load-procedures.service.spec.ts`.

```typescript
// `vi.mock('node:fs', ...)`, not `vi.spyOn`: the production service imports `* as fs from
// 'node:fs'`, and Vitest's ESM namespace object for that import is frozen — spying on it throws
// "Module namespace is not configurable in ESM" (measured). `vi.mock` intercepts the specifier
// itself, so every importer of `node:fs` in this file's module graph resolves to the mocked
// module.
const { mockReaddir, mockReadFile, mockExists } = vi.hoisted(() => ({
  mockReaddir: vi.fn(),
  mockReadFile: vi.fn(),
  mockExists: vi.fn(),
}));

vi.mock('node:fs', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:fs')>();
  return {
    ...actual,
    readdirSync: mockReaddir,
    readFileSync: mockReadFile,
    existsSync: mockExists,
  };
});
```

## Unit Test — Guard (dual-context)

Catalyst guards override `getRequest(context)` via `Api.getRequestFromExecutionContext(context)` so
they work on both REST (HTTP) and GraphQL contexts. See `catalyst-nestjs-primitives` for the full
pattern. A test fakes both context shapes to exercise the override.

Real: `backend/src/@aurora/modules/authentication/infrastructure/guards/authentication-jwt.guard.spec.ts`.

```typescript
function makeHttpContext(userContainer: { user?: unknown }): ExecutionContext {
  return {
    getType: () => 'http',
    switchToHttp: () => ({ getRequest: () => userContainer }),
    getClass: () => ({ name: 'TestController' }),
    getHandler: () => ({ name: 'testHandler' }),
    getArgs: () => [],
    getArgByIndex: () => undefined,
    switchToRpc: () => ({}),
    switchToWs: () => ({}),
  } as unknown as ExecutionContext;
}

function makeGraphqlContext(userContainer: { user?: unknown }): ExecutionContext {
  return {
    getType: () => 'graphql',
    switchToHttp: () => ({ getRequest: () => ({}) }),
    getClass: () => ({ name: 'TestResolver' }),
    getHandler: () => ({ name: 'testQuery' }),
    getArgs: () => [null, null, { req: userContainer }, null],
    getArgByIndex: (index: number) => [null, null, { req: userContainer }, null][index],
    switchToRpc: () => ({}),
    switchToWs: () => ({}),
  } as unknown as ExecutionContext;
}
```

`Api.getRequestFromExecutionContext()` inspects `context.getType()`; the fake must return `'http'`
or `'graphql'` to drive the branch under test. A thorough guard test exercises both branches. Spy
on the guard's own superclass method with
`vi.spyOn(Object.getPrototypeOf(Object.getPrototypeOf(guard)), 'canActivate')` when the guard
delegates to Passport's base implementation — that pattern is in the same file.

## E2E Tests — supertest (REST + GraphQL)

Both variants assume an already-bootstrapped `INestApplication` set up in `beforeAll`. The
authenticated account MUST hold the permission the endpoint's `@Auth(...)` decorator requires.

Bring the app up with `await app.listen(0, '127.0.0.1')`, never with `init()` alone, before any
`request(app.getHttpServer())`. `listen` runs `init()` itself when the app is not initialized
yet, so it replaces the `init()` call. Why: handed an unbound server, supertest calls
`listen(0)` with no host, and Node binds the dual-stack `::` on a fresh port per request, then
sends the request to `127.0.0.1:<port>`. On macOS that bind succeeds even when another process
(an editor, a desktop app) already listens on `127.0.0.1` on that port, so the request reaches
the foreign process and the test sees a random 404. A server that is already listening is
reused by supertest, and binding it to `127.0.0.1` makes the OS pick a port free there. Every
secondary app (`scopedApp`, a variant without a module) follows the same rule; an app that
never receives HTTP requests keeps `init()`.

Real: `backend/test/acceptance/o-auth/token-masking.e2e-spec.ts` seeds an account with
`d_permissions` via a raw insert and mints a bearer for it. A bearer is only valid with a live
`o_auth_access_token` row, so e2e specs mint it with `test/acceptance/authentication/authentication-access-token.fixture.ts` (inserts the row and signs through the real port):

```typescript
const insertAccount = async (id: string, permissions: string[]) => {
  const dPermissions = JSON.stringify({ all: permissions });
  await db.execute(sql`
    INSERT INTO iam_account (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
    VALUES (${id}, 'USER', ${`e2e-${id}@test.local`}, ${`e2e-${id}`},
      true, ${BOOTSTRAP_OAUTH_CLIENT_ID}, ARRAY[]::varchar[], ${dPermissions}::jsonb,
      ARRAY[]::uuid[], NOW())
  `);
};

readerToken = (await createAccessTokenFixture(db, jwtSigner, { accountId: READER_ID })).token;

const res = await request(app.getHttpServer())
  .post('/graphql')
  .set('Authorization', `Bearer ${readerToken}`)
  .set('Content-Type', 'application/json')
  .send({ query: QUERY, variables: { query: { where: { id: { eq: ACCESS_TOKEN_ID } } } } })
  .expect(200);
```

The REST shape is the same request builder against a REST path instead of `/graphql`:

```typescript
await request(app.getHttpServer())
  .post('/iam/tag')
  .set('Authorization', `Bearer ${authenticatedToken}`)
  .send({ id: 'uuid-1', name: 'feature' })
  .expect(201);
```

## Seeds as Testing Utilities

Two patterns coexist, both real:

- **Import the seed's permission ids** — `backend/src/@app/iam/iam.seed.ts` (and the equivalent
  `library.seed.ts` / `o-auth.seed.ts`) export `boundedContexts[]`, `permissions[]`, `roles[]`.
  Preferred when the test wires a real repository/service and needs the exact permission id
  strings, so it drifts with the seed instead of hardcoding a copy.
- **Raw SQL insert with a literal `d_permissions` jsonb**, as in the token-masking e2e above.
  Preferred for a standalone e2e that seeds its own fixture rows directly against the database.

For any e2e test of an `@Auth('<permission>')`-protected endpoint, the authenticated account MUST
hold that permission in its `dPermissions.all`. `AuthorizationPermissionsGuard` reads
`user.dPermissions.all` and compares via `Arr.intersects` — no match throws `ForbiddenException`
(HTTP 403; over GraphQL the response is 200 with `extensions.code: 'FORBIDDEN'` and
`extensions.originalError.statusCode: 403`). See `catalyst-nestjs-primitives` for the convention.

## Load measurements

Volume and throughput measurements (p50/p95, queue drain time) are not behaviour tests. In the
Aurora Catalyst reference app they live in `backend/test/load/`, run with `pnpm test:load` against a
throwaway database and Redis, never in CI; read `backend/test/load/README.md` before adding or
running one. The CLI scaffold does not ship that directory: a generated project has none.

A port with several adapters gets a shared contract battery (`describe<Port>Contract(factory)` in the port's
`domain/testing/`, each adapter spec calling it with a faked transport): see the `assistant-voice` README
(`backend/src/@app/tools/assistant-voice/README.md`).

## Anti-patterns

1. **`handler.execute(...)`.** → Catalyst handlers have `main()`, not `execute()`.

2. **Testing `@ApplySchema` / `@Format` / `@Sanitize` / `@EmitEvent` decorator internals.** → Those
   live in `@aurorajs.dev/core-back` and are maintained upstream. Your catalyst test consumes their
   behavior; it does not test them.

3. **Writing a handler test without `EventEmitter2` in `providers`.** → Every write handler with
   `@EmitEvent` fails silently or errors because `this.eventEmitter.emit(...)` has no target. Always
   add `{ provide: EventEmitter2, useValue: { emit: vi.fn() } }` to the providers list.

4. **Asserting against plaintext passwords after `@ApplySchema`.** → `@Sanitize` bcrypt-hashed the
   payload before `main()` ran. Assert on the shape (`expect.any(String)`), not the literal value.

5. **Asserting `result.password` on a read handler.** → `@Format` returned `undefined` for fields
   the schema masks. Assert only on fields the schema exposes.

6. **Hardcoding `dPermissions.all` in test fixtures instead of using the seeds.** → The real seed
   evolves; hardcoded fixtures drift. Import the seed's `permissions` array (or the raw-SQL
   fixture pattern above) instead of retyping permission strings.

7. **Two `vi.mock()` calls for the same specifier in one file.** → Order-dependent and confusing;
   the second silently wins. Merge them into one factory.

8. **`vi.spyOn` on a namespace import (`import * as fs from 'node:fs'`).** → Vitest's ESM
   namespace object is frozen; spying throws "Module namespace is not configurable in ESM". Use
   `vi.mock` on the specifier instead (see the `vi.hoisted` anchor above).

## Cross-references

- **`catalyst-handler-composer`** — handler shape under test.
- **`catalyst-field-schema`** — what the decorators do; the field catalog for masked/sanitized
  properties.
- **`catalyst-nestjs-primitives`** — the dual-context pattern the guard anchor exercises.
- **`catalyst-project-structure`** — where test files live on disk: co-located `.spec.ts` next to
  the handler they test; BC e2e/acceptance specs under `backend/test/acceptance/<bc>/` (one folder
  per bounded context), while the `app.e2e-spec.ts` scaffold smoke stays at `test/` root. Also the
  source of truth for the explicit-specifier import convention every spec's own imports follow.
- **`scripts/contracts/README.md`** (not a skill — a monorepo-level suite) — when the assertion is
  that a BACKEND artefact agrees with a FRONTEND one, a spec here cannot make it honestly: it would
  compare the backend value against a literal the spec itself declares, staying green while the two
  sides disagree. Read the four admission conditions in that README before writing a cross-side
  contract test.
