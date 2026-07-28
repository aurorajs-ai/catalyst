/**
 * E2E acceptance test — exceptions thrown INSIDE `@aurorajs.dev/core-back` must reach the client
 * with the status they declare, over both transports.
 *
 * Regression guard for the change `consolidate-core-back-into-monorepo`. Today core-back is
 * consumed via `link:../../aurora-core-back`, which means it resolves `@nestjs/common` from its
 * OWN pnpm store — a second physical copy. Measured on the current tree:
 *
 *   require.resolve('@nestjs/common') from backend/src  → …/aurora-catalyst/node_modules/.pnpm/…
 *   require.resolve('@nestjs/common') from core-back    → …/aurora-core-back/node_modules/.pnpm/…
 *   HttpException same class: false
 *
 * `BaseExceptionFilter` (the installed one — this project registers no custom filter) does
 * `if (!(exception instanceof HttpException)) return this.handleUnknownError(...)`, and its
 * `isHttpError` fallback reads `err.statusCode`, which `HttpException` does not expose. So an
 * exception constructed inside core-back should be answered as a generic 500 instead of its
 * declared status.
 *
 * WHY UPDATE AND DELETE, NOT `findById`: core-back throws `NotFoundException` at
 * `drizzle.repository.ts:396` (update) and `:599` (delete), where the repository loads the
 * previous state for auditing before mutating. `findById` never reaches those throws — a test
 * written against it would pass for the wrong reason.
 *
 * EXPECTED OUTCOME IS NOT PREJUDGED. The mechanism above is verified for REST. The GraphQL
 * pipeline goes through the Apollo driver and has NOT been executed, so it may well tolerate the
 * duplication. This spec asserts the CORRECT behaviour (404 / NOT_FOUND) on both transports;
 * whichever cases fail today are exactly the ones the consolidation must fix, and whichever pass
 * narrow the blast radius. Do not weaken an assertion to make this file green — see task 1.2 of
 * the change.
 *
 * Bootstrap recipe (real `AppModule`, real DB, real repositories, real `@Auth` guards, only the
 * auth STRATEGY swapped) is taken verbatim from `user-sensitive-fields-masking.e2e-spec.ts`.
 * No fixture rows are created: the whole point is an id that does not exist.
 *
 * @see openspec/changes/consolidate-core-back-into-monorepo/design.md — D8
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

import { ACCOUNT_LOADER } from '@aurora/modules/authentication/domain/ports';
import { LocalProviderAdapter } from '@aurora/modules/authentication/infrastructure/strategies/local-provider/local-provider.adapter';
import { INestApplication } from '@nestjs/common';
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

const accountWithTagWrite = {
  id: 'e2e-core-back-exception-status',
  dPermissions: { all: ['iam.tag.update', 'iam.tag.delete'] },
};

/**
 * Pulls the HTTP status out of a GraphQL error however the Apollo driver chose to expose it.
 * Kept deliberately permissive: the whole question this spec answers is which of these shapes
 * the GraphQL pipeline actually produces, so it must not assume one.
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

    token = new JwtService({ secret: TEST_JWT_SECRET }).sign({ sub: accountWithTagWrite.id });
  }, 60_000);

  afterAll(async () => {
    delete process.env.OAUTH_STRATEGY;
    delete process.env.OAUTH_PRIVATE_KEY_PATH;
    rmSync(tmpKeysDir, { recursive: true, force: true });
    await app?.close();
  }, 30_000);

  const authHeader = () => `Bearer ${token}`;

  it('case 1 — REST update-by-id on a missing id answers 404, not a generic 500', async () => {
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
  });

  it('case 2 — REST delete-by-id on a missing id answers 404, not a generic 500', async () => {
    const res = await request(app.getHttpServer())
      .delete(`/iam/tag/delete/${missingTagId}`)
      .set('Authorization', authHeader());

    expect(res.status).toBe(404);
  });

  it('case 3 — GraphQL update-by-id on a missing id reports not-found, not an internal error', async () => {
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
  });

  it('case 4 — GraphQL delete-by-id on a missing id reports not-found, not an internal error', async () => {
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
  });
});
