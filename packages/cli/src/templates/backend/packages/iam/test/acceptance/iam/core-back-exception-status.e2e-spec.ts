/**
 * E2E acceptance test — exceptions thrown INSIDE `@aurorajs.dev/core-back` keep their declared
 * status once they cross the package boundary.
 *
 * Regression guard for the change `consolidate-core-back-into-monorepo`. core-back is now the
 * workspace package `packages/core-back` (`workspace:*`), so ONE install satisfies both sides and
 * `@nestjs/common` resolves to a single physical copy. Before that it was consumed via
 * `link:../../aurora-core-back` and resolved its OWN copy — a second `HttpException` CLASS.
 *
 * Why a second class breaks things: `BaseExceptionFilter` (the installed one — this project
 * registers no custom filter) does `if (!(exception instanceof HttpException)) return
 * this.handleUnknownError(...)`, and its `isHttpError` fallback reads `err.statusCode`, which
 * `HttpException` does not expose. An exception constructed inside core-back would therefore be
 * answered as a generic 500 instead of its declared status.
 *
 * ── The two groups below are NOT the same test, and the difference is the whole point ──────────
 *
 * GROUP A — the real boundary guard. It calls core-back's `DrizzleCatalystRepository.updateById` /
 * `.deleteById` DIRECTLY, through the container-resolved `IamDrizzleTagRepository`, and asserts
 * the rejected error is `instanceof` the BACKEND's `HttpException`. That single assertion is what
 * fails the moment a second physical copy of `@nestjs/common` reappears — nothing else here can
 * detect it. The message assertion (`IamTag not found`) proves the error really originated inside
 * the package rather than in consumer code.
 *
 * GROUP B — transport mapping only. The REST/GraphQL cases below never reach core-back's throw
 * sites: `IamUpdateTagByIdHandler` and `IamDeleteTagByIdHandler` PRE-CHECK with `findByIdService`
 * and throw their OWN `NotFoundException`, imported from the consumer's `@nestjs/common` — the
 * copy that was never duplicated. So these four cases exercise the HANDLER's not-found path and
 * how each transport maps it to a status, which is worth guarding, but they say NOTHING about the
 * package boundary. They assert on the response message as well as the status precisely so a
 * plain routing 404 cannot satisfy them.
 *
 * WHY UPDATE AND DELETE, NOT `findById`: core-back throws `NotFoundException` in `updateById` and
 * `deleteById` (`drizzle-catalyst.repository.ts`, where the repository loads the previous state
 * for auditing). `findById` returns `undefined` and never reaches a throw.
 *
 * Bootstrap recipe (real `AppModule`, real DB, real repositories, real `@Auth` guards, only the
 * auth STRATEGY swapped) and the deferred `require()` after `app.init()` for VALUE imports are
 * taken verbatim from `user-sensitive-fields-masking.e2e-spec.ts` — the `@app/iam/tag` barrel
 * imports its own repository file, which imports back FROM the barrel (codegen convention), so a
 * static top-level VALUE import here would make this spec the module-graph entry point and risk
 * freezing `undefined` into the barrel's exported arrays. Only TYPE-ONLY imports at module scope.
 *
 * No fixture rows are created: the whole point is an id that does not exist.
 *
 * @see openspec/changes/consolidate-core-back-into-monorepo/design.md — D8
 * @see openspec/changes/consolidate-core-back-into-monorepo/results-1.2-exception-status.md
 * @see scripts/check-peer-singleton.ts — the static half of the same property
 * @see project memory "Jest + @Auth ESM limitation"
 */

// Mock ESM-importing module BEFORE imports (jwks-rsa ESM blocker — project memory).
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

// TYPE-ONLY static import (erased at runtime) — see file-header comment for why the VALUE import
// is deferred to a post-`app.init()` `require()`.
import type { IamDrizzleTagRepository } from '@app/iam/tag/infrastructure/drizzle/iam-drizzle-tag.repository';

import { ACCOUNT_LOADER } from '@aurora/modules/authentication/domain/ports';
import { LocalProviderAdapter } from '@aurora/modules/authentication/infrastructure/strategies/local-provider/local-provider.adapter';
// `HttpException` MUST come from the BACKEND's own `@nestjs/common`. This import is the load-
// bearing part of group A: if core-back ever resolves a second copy again, the exception it
// constructs stops being an instance of THIS class and group A goes red.
import { HttpException, INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { generateKeyPairSync, randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ExtractJwt } from 'passport-jwt';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../../../src/app.module';

const TEST_JWT_SECRET = 'core-back-exception-status-e2e-secret';

/** The message core-back builds: `${this.aggregateName} not found`. No id in it. */
const CORE_BACK_NOT_FOUND_MESSAGE = 'IamTag not found';

const accountWithTagWrite = {
  id: 'e2e-core-back-exception-status',
  dPermissions: { all: ['iam.tag.update', 'iam.tag.delete'] },
};

/**
 * Runs `operation` and returns the value it REJECTED with, failing the test if it resolves.
 *
 * Written out rather than using `rejects.toThrow` because group A needs several assertions on the
 * same error object — its class identity above all.
 */
const captureRejection = async (operation: () => Promise<unknown>): Promise<unknown> => {
  try {
    await operation();
  } catch (error) {
    return error;
  }

  throw new Error('Expected the repository call to reject, but it resolved.');
};

/**
 * Pulls the HTTP status out of a GraphQL error however the Apollo driver chose to expose it.
 * Kept permissive: the driver's error shape is not what this spec is pinning down.
 */
const statusOfGraphQLError = (error: Record<string, unknown> | undefined): unknown => {
  const extensions = (error?.extensions ?? {}) as Record<string, unknown>;
  const originalError = (extensions.originalError ?? {}) as Record<string, unknown>;

  return originalError.statusCode ?? extensions.status ?? extensions.code;
};

describe('core-back exceptions — declared status survives the package boundary (e2e)', () => {
  let app: INestApplication<App>;
  let moduleRef: TestingModule;
  let tmpKeysDir: string;
  let token: string;
  let tagRepository: IamDrizzleTagRepository;

  // An id that provably does not exist: generated per run, never inserted.
  const missingTagId = randomUUID();

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    // JwtSignerAdapter reads a real RSA key from disk at DI-container compile time regardless of
    // the overridden LocalProviderAdapter below.
    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-keys-'));
    const { privateKey } = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      privateKeyEncoding: { type: 'pkcs1', format: 'pem' },
      publicKeyEncoding: { type: 'spki', format: 'pem' },
    });
    const privateKeyPath = join(tmpKeysDir, 'oauth-private.key');
    writeFileSync(privateKeyPath, privateKey);
    process.env.OAUTH_PRIVATE_KEY_PATH = privateKeyPath;

    moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(ACCOUNT_LOADER)
      .useValue({ loadById: jest.fn() })
      .overrideProvider(LocalProviderAdapter)
      .useValue({
        getPassportOptions: () => ({
          jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
          passReqToCallback: true,
          secretOrKey: TEST_JWT_SECRET,
        }),
        validate: (_req: unknown, payload: { sub: string }) =>
          Promise.resolve(payload.sub === accountWithTagWrite.id ? accountWithTagWrite : undefined),
      })
      .compile();

    app = moduleRef.createNestApplication();
    await app.init();

    // Deferred `require()` AFTER AppModule finished loading — see file-header comment.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const tagRepositoryModule = require('@app/iam/tag/infrastructure/drizzle/iam-drizzle-tag.repository');
    const TagRepositoryClass: typeof IamDrizzleTagRepository =
      tagRepositoryModule.IamDrizzleTagRepository;

    tagRepository = moduleRef.get(TagRepositoryClass, { strict: false });

    token = new JwtService({ secret: TEST_JWT_SECRET }).sign({ sub: accountWithTagWrite.id });
  }, 60_000);

  afterAll(async () => {
    delete process.env.OAUTH_STRATEGY;
    delete process.env.OAUTH_PRIVATE_KEY_PATH;
    rmSync(tmpKeysDir, { recursive: true, force: true });
    await app?.close();
  }, 30_000);

  const authHeader = () => `Bearer ${token}`;

  // ───────────────────────────────────────────────────────────────────────────
  // GROUP A — the package boundary itself.
  //
  // These two cases are the reason this file exists. They bypass every handler and hit core-back's
  // own throw sites, so the exception under assertion is one core-back CONSTRUCTED.
  // ───────────────────────────────────────────────────────────────────────────
  describe('group A — an exception constructed INSIDE core-back keeps its identity and status', () => {
    it("updateById on a missing id rejects with the backend's own HttpException, 404, core-back's message", async () => {
      const error = await captureRejection(() =>
        tagRepository.updateById({ id: missingTagId, name: 'does-not-matter' }),
      );

      // THE load-bearing assertion: a second physical `@nestjs/common` makes this fail.
      expect(error).toBeInstanceOf(HttpException);

      const httpException = error as HttpException;
      expect(httpException.getStatus()).toBe(404);

      // The message proves the throw came from INSIDE the package: core-back says
      // "IamTag not found", while IamUpdateTagByIdHandler would say
      // "IamTag with id: <uuid>, not found".
      expect(httpException.message).toBe(CORE_BACK_NOT_FOUND_MESSAGE);
      expect(httpException.message).not.toContain(missingTagId);
    });

    it("deleteById on a missing id rejects with the backend's own HttpException, 404, core-back's message", async () => {
      const error = await captureRejection(() => tagRepository.deleteById(missingTagId));

      expect(error).toBeInstanceOf(HttpException);

      const httpException = error as HttpException;
      expect(httpException.getStatus()).toBe(404);
      expect(httpException.message).toBe(CORE_BACK_NOT_FOUND_MESSAGE);
      expect(httpException.message).not.toContain(missingTagId);
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // GROUP B — transport mapping of the HANDLER's own not-found path.
  //
  // NOT a boundary test: `IamUpdateTagByIdHandler` / `IamDeleteTagByIdHandler` pre-check with
  // `findByIdService` and throw their OWN NotFoundException (consumer's `@nestjs/common`), so
  // core-back's throw sites are unreachable from here. What these guard is that a not-found
  // reaches the client as 404 / NOT_FOUND over each transport, with the handler's message intact
  // — the message assertions are what stop a plain routing 404 from passing.
  // ───────────────────────────────────────────────────────────────────────────
  describe("group B — the HANDLER's not-found path maps to 404 over each transport", () => {
    /** What `IamUpdateTagByIdHandler` / `IamDeleteTagByIdHandler` build. Carries the id. */
    const handlerNotFoundMessage = () => `IamTag with id: ${missingTagId}, not found`;

    it('case 1 — REST update-by-id on a missing id answers 404 with the handler message', async () => {
      const res = await request(app.getHttpServer())
        .put('/iam/tag/update')
        .set('Authorization', authHeader())
        // Explicit Content-Type: the e2e harness's `mime` mock (jest-e2e moduleNameMapper) makes
        // superagent's implicit `.type('json')` shorthand resolve to `null`, which breaks its JSON
        // body serialization (`.send({...})` throws a byteLength TypeError). Same documented
        // constraint as `user-sensitive-fields-masking.e2e-spec.ts`.
        .set('Content-Type', 'application/json')
        .send({ id: missingTagId, name: 'does-not-matter' });

      expect(res.status).toBe(404);
      // Body assertion: a 404 from an unmatched route would carry "Cannot PUT /..." instead.
      expect(res.body.message).toBe(handlerNotFoundMessage());
    });

    it('case 2 — REST delete-by-id on a missing id answers 404 with the handler message', async () => {
      const res = await request(app.getHttpServer())
        .delete(`/iam/tag/delete/${missingTagId}`)
        .set('Authorization', authHeader());

      expect(res.status).toBe(404);
      expect(res.body.message).toBe(handlerNotFoundMessage());
    });

    it('case 3 — GraphQL update-by-id on a missing id reports 404 with the handler message', async () => {
      const res = await request(app.getHttpServer())
        .post('/graphql')
        .set('Authorization', authHeader())
        .set('Content-Type', 'application/json') // see case 1 — `mime` mock breaks the shorthand
        .send({
          query: `mutation ($payload: IamUpdateTagByIdInput!) {
            iamUpdateTagById(payload: $payload) { id name }
          }`,
          variables: { payload: { id: missingTagId, name: 'does-not-matter' } },
        });

      const error = res.body.errors?.[0];

      expect(error).toBeDefined();
      expect(statusOfGraphQLError(error)).toBe(404);
      // Without this, a schema/validation error would also produce an `errors[0]` and pass.
      expect(error.message).toBe(handlerNotFoundMessage());
    });

    it('case 4 — GraphQL delete-by-id on a missing id reports 404 with the handler message', async () => {
      const res = await request(app.getHttpServer())
        .post('/graphql')
        .set('Authorization', authHeader())
        .set('Content-Type', 'application/json') // see case 1 — `mime` mock breaks the shorthand
        .send({
          query: `mutation ($id: ID!) {
            iamDeleteTagById(id: $id) { id name }
          }`,
          variables: { id: missingTagId },
        });

      const error = res.body.errors?.[0];

      expect(error).toBeDefined();
      expect(statusOfGraphQLError(error)).toBe(404);
      expect(error.message).toBe(handlerNotFoundMessage());
    });
  });
});
