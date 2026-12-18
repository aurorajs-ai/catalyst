/**
 * E2E — the stateless test of an UNSAVED file storage secret (change
 * `add-tools-unsaved-secret-connection-test`).
 *
 * Boots the real app against the database and drives the real REST/GraphQL transports. The provider
 * catalog is overridden by a fake descriptor, so no scenario connects to an SFTP server: the fake
 * parser rejects a secret without `hostKeyFingerprint`, and the fake test answers
 * `INVALID_CREDENTIALS` for a secret that contains `REJECTED`.
 *
 * Scenarios (delta spec `tools-file-storage-catalog`):
 * - "A working unsaved secret" / "Rejected unsaved credentials"
 * - "A malformed unsaved secret" (400 naming the field, the server is not contacted)
 * - "Testing while editing a verified file storage" (the stored row is untouched)
 * - "Testing an unsaved secret needs create or update permission"
 */

import { BOOTSTRAP_OAUTH_CLIENT_ID } from '@api/o-auth/o-auth-bootstrap.seeder.js';
import { JWT_SIGNER, type IJwtSigner } from '@aurora/modules/authentication/domain/ports/index.js';
import {
  FILE_STORAGE_ERROR_CODE,
  FileStorageCatalogProviders,
  FileStorageError,
} from '@aurora/modules/file-storage/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { generateKeyPairSync, randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../../../src/app.module.js';
import {
  createAccessTokenFixture,
  deleteAccessTokenFixtures,
} from '../authentication/authentication-access-token.fixture.js';

const SAVE_PERMISSIONS = ['tools.fileStorage.create', 'tools.fileStorage.get'];

describe('tools/file-storage unsaved connection test (e2e)', () => {
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let jwtSigner: IJwtSigner;
  let tmpKeysDir: string;

  const SUFFIX = randomUUID().slice(0, 8);
  // Sentinel that must never come back in a response.
  const PASSWORD = `pw-${SUFFIX}-never-echoed`;
  const accounts = {
    createOnly: { id: randomUUID(), permissions: ['tools.fileStorage.create'], token: '' },
    updateOnly: { id: randomUUID(), permissions: ['tools.fileStorage.update'], token: '' },
    getOnly: { id: randomUUID(), permissions: ['tools.fileStorage.get'], token: '' },
    saver: { id: randomUUID(), permissions: SAVE_PERMISSIONS, token: '' },
  };
  const fileStorageIds: string[] = [];

  // The fake descriptor: one parse and one test, both observable.
  const parse = vi.fn();
  const testConnection = vi.fn();

  const secretJson = (overrides: Record<string, unknown> = {}) =>
    JSON.stringify({
      host: `sftp-${SUFFIX}.e2e.test`,
      hostKeyFingerprint: `SHA256:${'A'.repeat(43)}`,
      password: PASSWORD,
      ...overrides,
    });

  const rest = (token: string, body: Record<string, unknown>) =>
    request(app.getHttpServer())
      .post('/tools/file-storage/test-unsaved-connection')
      .set('Authorization', `Bearer ${token}`)
      .send(body);

  const graphql = (token: string, secret: string) =>
    request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json')
      .send({
        query: `mutation {
          toolsTestUnsavedConnectionFileStorage(
            payload: { provider: SFTP, secret: ${JSON.stringify(secret)} }
          ) { success errorCode }
        }`,
      });

  const countFileStorages = async () => {
    const result = await db.execute<{ n: number }>(
      sql`SELECT COUNT(*)::int AS n FROM tools_file_storage`,
    );
    return result.rows[0].n;
  };

  const storedFileStorage = async (id: string) => {
    const result = await db.execute<{ secret: string; status: string }>(
      sql`SELECT secret, status FROM tools_file_storage WHERE id = ${id}`,
    );
    return result.rows[0];
  };

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-file-storage-unsaved-keys-'));
    const { privateKey, publicKey } = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      privateKeyEncoding: { type: 'pkcs1', format: 'pem' },
      publicKeyEncoding: { type: 'spki', format: 'pem' },
    });
    const privateKeyPath = join(tmpKeysDir, 'oauth-private.key');
    const publicKeyPath = join(tmpKeysDir, 'oauth-public.key');
    writeFileSync(privateKeyPath, privateKey);
    writeFileSync(publicKeyPath, publicKey);
    process.env.OAUTH_PRIVATE_KEY_PATH = privateKeyPath;
    process.env.OAUTH_PUBLIC_KEY_PATH = publicKeyPath;

    const moduleRef: TestingModule = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(FileStorageCatalogProviders)
      .useValue({ descriptor: () => ({ parse, testConnection, template: '{}' }) })
      .compile();

    app = moduleRef.createNestApplication();
    await app.listen(0, '127.0.0.1');

    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });
    jwtSigner = moduleRef.get(JWT_SIGNER, { strict: false });

    for (const account of Object.values(accounts)) {
      await db.execute(sql`
        INSERT INTO iam_account (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
        VALUES (
          ${account.id}, 'USER', ${`e2e-fs-unsaved-${account.id}@test.local`}, ${`e2e-fs-unsaved-${account.id}`},
          true, ${BOOTSTRAP_OAUTH_CLIENT_ID}, ARRAY[]::varchar[],
          ${JSON.stringify({ all: account.permissions })}::jsonb, ARRAY[]::uuid[], NOW()
        )
      `);
      account.token = (
        await createAccessTokenFixture(db, jwtSigner, { accountId: account.id })
      ).token;
    }
  }, 60_000);

  beforeEach(() => {
    parse.mockReset();
    testConnection.mockReset();
    parse.mockImplementation((secret: string) => {
      if (!secret.includes('hostKeyFingerprint')) {
        throw new FileStorageError(
          FILE_STORAGE_ERROR_CODE.INVALID_SECRET,
          '"hostKeyFingerprint" is required',
        );
      }
    });
    testConnection.mockImplementation(async (secret: string) =>
      secret.includes('REJECTED')
        ? { success: false, errorCode: FILE_STORAGE_ERROR_CODE.INVALID_CREDENTIALS }
        : { success: true },
    );
  });

  afterAll(async () => {
    if (db) {
      await deleteAccessTokenFixtures(db);
      for (const id of fileStorageIds) {
        await db.execute(sql`DELETE FROM tools_file_storage WHERE id = ${id}`);
      }
      for (const account of Object.values(accounts)) {
        await db.execute(sql`DELETE FROM iam_account WHERE id = ${account.id}`);
      }
    }
    delete process.env.OAUTH_STRATEGY;
    delete process.env.OAUTH_PRIVATE_KEY_PATH;
    delete process.env.OAUTH_PUBLIC_KEY_PATH;
    rmSync(tmpKeysDir, { recursive: true, force: true });
    await app?.close();
  }, 30_000);

  describe('results', () => {
    it('REST answers success for a working secret and hands the descriptor the PLAINTEXT secret', async () => {
      const secret = secretJson();

      const res = await rest(accounts.createOnly.token, { provider: 'SFTP', secret });

      expect(res.status).toBe(201);
      expect(res.body).toEqual({ success: true });
      expect(testConnection).toHaveBeenCalledWith(secret);
    });

    it('REST answers the failure code of the writer port for rejected credentials', async () => {
      const res = await rest(accounts.createOnly.token, {
        provider: 'SFTP',
        secret: secretJson({ password: `REJECTED-${PASSWORD}` }),
      });

      expect(res.status).toBe(201);
      expect(res.body).toEqual({ success: false, errorCode: 'INVALID_CREDENTIALS' });
      expect(JSON.stringify(res.body)).not.toContain(PASSWORD);
    });

    it('GraphQL answers success and failure with the same shape', async () => {
      const ok = await graphql(accounts.createOnly.token, secretJson());
      const rejected = await graphql(
        accounts.createOnly.token,
        secretJson({ password: `REJECTED-${PASSWORD}` }),
      );

      expect(ok.body.data.toolsTestUnsavedConnectionFileStorage).toEqual({
        success: true,
        errorCode: null,
      });
      expect(rejected.body.data.toolsTestUnsavedConnectionFileStorage).toEqual({
        success: false,
        errorCode: 'INVALID_CREDENTIALS',
      });
      expect(JSON.stringify(rejected.body)).not.toContain(PASSWORD);
    });
  });

  describe('a malformed secret', () => {
    it('REST rejects it with a 400 naming the field, echoing no value, without contacting the server', async () => {
      const res = await rest(accounts.createOnly.token, {
        provider: 'SFTP',
        secret: JSON.stringify({ host: `sftp-${SUFFIX}.e2e.test`, password: PASSWORD }),
      });

      expect(res.status).toBe(400);
      expect(res.body.translation).toBe('tools.error.fileStorageSecretInvalid');
      expect(res.body.message).toContain('hostKeyFingerprint');
      const serialized = JSON.stringify(res.body);
      expect(serialized).not.toContain(PASSWORD);
      expect(serialized).not.toContain(`sftp-${SUFFIX}`);
      expect(testConnection).not.toHaveBeenCalled();
    });

    it('GraphQL rejects it with an error naming the field and no value', async () => {
      const res = await graphql(
        accounts.createOnly.token,
        JSON.stringify({ host: `sftp-${SUFFIX}.e2e.test`, password: PASSWORD }),
      );

      expect(res.body.errors?.[0]?.message).toContain('hostKeyFingerprint');
      expect(JSON.stringify(res.body)).not.toContain(PASSWORD);
      expect(testConnection).not.toHaveBeenCalled();
    });
  });

  describe('it writes nothing', () => {
    it('a stored VERIFIED file storage keeps its secret and status, and no row is created', async () => {
      const id = randomUUID();
      fileStorageIds.push(id);
      const created = await request(app.getHttpServer())
        .post('/tools/file-storage/create')
        .set('Authorization', `Bearer ${accounts.saver.token}`)
        .send({ id, name: `E2E unsaved ${SUFFIX}`, provider: 'SFTP', secret: secretJson() });
      expect(created.status).toBe(201);
      await db.execute(sql`UPDATE tools_file_storage SET status = 'VERIFIED' WHERE id = ${id}`);
      const before = await storedFileStorage(id);
      const rowsBefore = await countFileStorages();

      // A failing test must not flip the stored status either.
      const res = await rest(accounts.createOnly.token, {
        provider: 'SFTP',
        secret: secretJson({ password: `REJECTED-${PASSWORD}` }),
      });

      expect(res.body.success).toBe(false);
      expect(await storedFileStorage(id)).toEqual(before);
      expect(await countFileStorages()).toBe(rowsBefore);
    });
  });

  describe('permissions', () => {
    it('an account with only create passes', async () => {
      const res = await rest(accounts.createOnly.token, { provider: 'SFTP', secret: secretJson() });

      expect(res.status).toBe(201);
    });

    it('an account with only update passes', async () => {
      const res = await rest(accounts.updateOnly.token, { provider: 'SFTP', secret: secretJson() });

      expect(res.status).toBe(201);
    });

    it('an account with only get is forbidden on REST and nothing is tested', async () => {
      const res = await rest(accounts.getOnly.token, { provider: 'SFTP', secret: secretJson() });

      expect(res.status).toBe(403);
      expect(testConnection).not.toHaveBeenCalled();
      expect(JSON.stringify(res.body)).not.toContain(PASSWORD);
    });

    it('an account with only get is forbidden on GraphQL and nothing is tested', async () => {
      const res = await graphql(accounts.getOnly.token, secretJson());

      expect(res.body.errors[0].extensions.code).toBe('FORBIDDEN');
      expect(res.body.data).toBeNull();
      expect(testConnection).not.toHaveBeenCalled();
    });
  });
});
