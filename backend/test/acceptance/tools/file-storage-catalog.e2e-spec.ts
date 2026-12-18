/**
 * E2E — `tools/file-storage` catalog and its link from `business-partner-portal/legal-entity`
 * (change `add-tools-file-storage`).
 *
 * Boots the real app against the database and drives the real REST/GraphQL transports. No scenario
 * connects to an SFTP server: every secret points at a host nothing listens on and no connection
 * test or write is requested.
 *
 * Scenarios (delta specs `tools-file-storage-catalog` and
 * `business-partner-portal-purchase-invoice-archiving`):
 * - "A valid secret is stored encrypted" (and no read returns it)
 * - "A malformed secret names the field"
 * - "A new secret resets a failing file storage" / "Editing the name keeps the secret"
 * - "The client cannot set the status"
 * - "Filtering by the secret is refused"
 * - Linking a legal entity: a valid link, an unknown id rejected by the FK, one file storage shared
 *   by two legal entities
 * - "Deleting a file storage a legal entity uses" / "Deleting an unused file storage", also in bulk
 * - A provider with no adapter is rejected
 */

import { BOOTSTRAP_OAUTH_CLIENT_ID } from '@api/o-auth/o-auth-bootstrap.seeder.js';
import { JWT_SIGNER, type IJwtSigner } from '@aurora/modules/authentication/domain/ports/index.js';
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

const PERMISSIONS = [
  'tools.fileStorage.create',
  'tools.fileStorage.get',
  'tools.fileStorage.update',
  'tools.fileStorage.delete',
  'businessPartnerPortal.legalEntity.create',
  'businessPartnerPortal.legalEntity.update',
];

// `SHA256:` plus 43 base64 characters: the only shape the SFTP parser accepts.
const HOST_KEY_FINGERPRINT = `SHA256:${'A'.repeat(43)}`;

describe('tools/file-storage catalog (e2e)', () => {
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let jwtSigner: IJwtSigner;
  let tmpKeysDir: string;
  let token: string;

  const SUFFIX = randomUUID().slice(0, 8);
  const ACCOUNT_ID = randomUUID();
  const COUNTRY_ID = randomUUID();
  // Sentinels that must never come back in a read, an error or a log-like body.
  const SECRET_HOST = `sftp-${SUFFIX}.e2e-file-storage.test`;
  const SECRET_PASSWORD = `pw-${SUFFIX}-never-echoed`;

  // Every row this suite creates, so `afterAll` deletes only its own data.
  const fileStorageIds: string[] = [];
  const legalEntityIds: string[] = [];

  const authed = (req: request.Test) => req.set('Authorization', `Bearer ${token}`);

  const secretJson = (overrides: Record<string, unknown> = {}) =>
    JSON.stringify({
      host: SECRET_HOST,
      port: 22,
      basePath: '/archive',
      hostKeyFingerprint: HOST_KEY_FINGERPRINT,
      credential: { type: 'PASSWORD', username: `user-${SUFFIX}`, password: SECRET_PASSWORD },
      ...overrides,
    });

  const createFileStorage = async (label: string, secret = secretJson()) => {
    const id = randomUUID();
    fileStorageIds.push(id);
    const res = await authed(request(app.getHttpServer()).post('/tools/file-storage/create')).send({
      id,
      name: `E2E ${label} ${SUFFIX}`,
      provider: 'SFTP',
      secret,
    });
    return { id, res };
  };

  const updateFileStorage = (body: Record<string, unknown>) =>
    authed(request(app.getHttpServer()).put('/tools/file-storage/update')).send(body);

  const findFileStorage = (id: string) =>
    authed(request(app.getHttpServer()).post(`/tools/file-storage/find/${id}`)).send({});

  const legalEntityBody = (label: string, archiveFileStorageId?: string) => {
    const id = randomUUID();
    legalEntityIds.push(id);
    return {
      id,
      code: `E2E-${label}-${SUFFIX}`,
      name: `E2E legal entity ${label}`,
      tin: `TIN-${label}-${SUFFIX}`,
      countryId: COUNTRY_ID,
      sendWithUnmatchedTaxes: false,
      sendWithAmbiguousTaxes: false,
      rowAmountTolerance: 0,
      totalAmountTolerance: 0,
      isActive: true,
      ...(archiveFileStorageId ? { archiveFileStorageId } : {}),
    };
  };

  const createLegalEntity = (body: ReturnType<typeof legalEntityBody>) =>
    authed(request(app.getHttpServer()).post('/business-partner-portal/legal-entity/create')).send(
      body,
    );

  const countRows = async (
    table: 'tools_file_storage' | 'business_partner_portal_legal_entity',
    id: string,
  ) => {
    const result = await db.execute<{ n: number }>(
      sql`SELECT COUNT(*)::int AS n FROM ${sql.identifier(table)} WHERE id = ${id}`,
    );
    return result.rows[0].n;
  };

  const storedFileStorage = async (id: string) => {
    const result = await db.execute<{ secret: string; status: string; name: string }>(
      sql`SELECT secret, status, name FROM tools_file_storage WHERE id = ${id}`,
    );
    return result.rows[0];
  };

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-file-storage-catalog-keys-'));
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

    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.listen(0, '127.0.0.1');

    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });
    jwtSigner = moduleRef.get(JWT_SIGNER, { strict: false });

    const dPermissions = JSON.stringify({ all: PERMISSIONS });
    await db.execute(sql`
      INSERT INTO iam_account (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
      VALUES (
        ${ACCOUNT_ID}, 'USER', ${`e2e-file-storage-catalog-${ACCOUNT_ID}@test.local`}, ${`e2e-file-storage-catalog-${ACCOUNT_ID}`},
        true, ${BOOTSTRAP_OAUTH_CLIENT_ID}, ARRAY[]::varchar[], ${dPermissions}::jsonb,
        ARRAY[]::uuid[], NOW()
      )
    `);

    await db.execute(sql`
      INSERT INTO common_country (id, iso_3166_alpha_2, iso_3166_alpha_3, iso_3166_numeric, created_at)
      VALUES (${COUNTRY_ID}, ${`F${SUFFIX.slice(0, 1)}`}, ${`F${SUFFIX.slice(0, 2)}`}, '996', NOW())
    `);

    token = (await createAccessTokenFixture(db, jwtSigner, { accountId: ACCOUNT_ID })).token;
  }, 60_000);

  afterAll(async () => {
    if (db) {
      await deleteAccessTokenFixtures(db);
      // FK-safe order: legal entities reference file storages and the country.
      for (const id of legalEntityIds) {
        await db.execute(sql`DELETE FROM business_partner_portal_legal_entity WHERE id = ${id}`);
      }
      for (const id of fileStorageIds) {
        await db.execute(sql`DELETE FROM tools_file_storage WHERE id = ${id}`);
      }
      await db.execute(sql`DELETE FROM common_country WHERE id = ${COUNTRY_ID}`);
      await db.execute(sql`DELETE FROM iam_account WHERE id = ${ACCOUNT_ID}`);
    }
    delete process.env.OAUTH_STRATEGY;
    delete process.env.OAUTH_PRIVATE_KEY_PATH;
    delete process.env.OAUTH_PUBLIC_KEY_PATH;
    rmSync(tmpKeysDir, { recursive: true, force: true });
    await app?.close();
  }, 30_000);

  describe('secret and status', () => {
    it('A valid secret is stored encrypted, the status is CONFIGURED and no read returns the secret', async () => {
      const { id, res } = await createFileStorage('stored');
      expect(res.status).toBe(201);

      const stored = await storedFileStorage(id);
      expect(stored.status).toBe('CONFIGURED');
      expect(stored.secret).not.toBe(secretJson());
      expect(stored.secret).not.toContain(SECRET_HOST);
      expect(stored.secret).not.toContain(SECRET_PASSWORD);

      const read = await findFileStorage(id);
      expect(read.status).toBe(200);
      expect(read.body.status).toBe('CONFIGURED');
      // Masked on read: no value, neither in clear nor encrypted.
      expect(read.body.secret ?? null).toBeNull();
      const serialized = JSON.stringify(read.body);
      expect(serialized).not.toContain(SECRET_HOST);
      expect(serialized).not.toContain(SECRET_PASSWORD);
      expect(serialized).not.toContain(stored.secret);
    });

    it('The creating response carries no secret either', async () => {
      const { res } = await createFileStorage('create-response');

      expect(res.status).toBe(201);
      const serialized = JSON.stringify(res.body);
      expect(serialized).not.toContain(SECRET_HOST);
      expect(serialized).not.toContain(SECRET_PASSWORD);
    });

    it('A provider with no adapter (AZURE_BLOB) is rejected naming the provider and nothing is stored', async () => {
      const id = randomUUID();
      fileStorageIds.push(id);

      const res = await authed(
        request(app.getHttpServer()).post('/tools/file-storage/create'),
      ).send({
        id,
        name: `E2E azure ${SUFFIX}`,
        provider: 'AZURE_BLOB',
        secret: secretJson(),
      });

      expect(res.status).toBe(400);
      expect(JSON.stringify(res.body)).toContain('provider');
      expect(await countRows('tools_file_storage', id)).toBe(0);
    });

    it('A malformed secret names the field and echoes no value: 400 and nothing is stored', async () => {
      const { id, res } = await createFileStorage(
        'bad-port',
        secretJson({ port: 70000, basePath: `/leak-${SUFFIX}` }),
      );

      expect(res.status).toBe(400);
      expect(res.body.translation).toBe('tools.error.fileStorageSecretInvalid');
      expect(res.body.message).toContain('port');
      const serialized = JSON.stringify(res.body);
      expect(serialized).not.toContain('70000');
      expect(serialized).not.toContain(SECRET_HOST);
      expect(serialized).not.toContain(SECRET_PASSWORD);
      expect(serialized).not.toContain(`leak-${SUFFIX}`);
      expect(await countRows('tools_file_storage', id)).toBe(0);
    });

    it('A secret without hostKeyFingerprint is rejected naming the field and nothing is stored', async () => {
      const { id, res } = await createFileStorage(
        'no-fingerprint',
        secretJson({ hostKeyFingerprint: undefined }),
      );

      expect(res.status).toBe(400);
      expect(res.body.translation).toBe('tools.error.fileStorageSecretInvalid');
      expect(res.body.message).toContain('hostKeyFingerprint');
      expect(await countRows('tools_file_storage', id)).toBe(0);
    });

    it('Editing the name keeps the secret and the status', async () => {
      const { id } = await createFileStorage('rename');
      await db.execute(sql`UPDATE tools_file_storage SET status = 'VERIFIED' WHERE id = ${id}`);
      const before = await storedFileStorage(id);

      const res = await updateFileStorage({ id, name: `E2E renamed ${SUFFIX}` });

      expect(res.status).toBe(200);
      const after = await storedFileStorage(id);
      expect(after.name).toBe(`E2E renamed ${SUFFIX}`);
      expect(after.secret).toBe(before.secret);
      expect(after.status).toBe('VERIFIED');
    });

    it('A new secret resets a failing file storage to CONFIGURED', async () => {
      const { id } = await createFileStorage('reset');
      await db.execute(
        sql`UPDATE tools_file_storage SET status = 'CONNECTION_ERROR' WHERE id = ${id}`,
      );
      const before = await storedFileStorage(id);

      const res = await updateFileStorage({
        id,
        secret: secretJson({ basePath: '/archive-new' }),
      });

      expect(res.status).toBe(200);
      const after = await storedFileStorage(id);
      expect(after.status).toBe('CONFIGURED');
      expect(after.secret).not.toBe(before.secret);
    });

    it('An update with a malformed secret is rejected and the stored secret and status are untouched', async () => {
      const { id } = await createFileStorage('bad-update');
      await db.execute(sql`UPDATE tools_file_storage SET status = 'VERIFIED' WHERE id = ${id}`);
      const before = await storedFileStorage(id);

      const res = await updateFileStorage({ id, secret: secretJson({ port: 0 }) });

      expect(res.status).toBe(400);
      expect(res.body.message).toContain('port');
      const after = await storedFileStorage(id);
      expect(after.secret).toBe(before.secret);
      expect(after.status).toBe('VERIFIED');
    });

    describe('The client cannot set the status: GraphQL rejects it in the inputs', () => {
      const graphql = (query: string) =>
        authed(request(app.getHttpServer()).post('/graphql'))
          .set('Content-Type', 'application/json')
          .send({ query });

      it('create input rejects status and nothing is stored', async () => {
        const id = randomUUID();
        fileStorageIds.push(id);

        const res = await graphql(`mutation {
          toolsCreateFileStorage(payload: {
            id: "${id}", name: "E2E status ${SUFFIX}", provider: SFTP,
            secret: ${JSON.stringify(secretJson())}, status: VERIFIED
          }) { id }
        }`);

        expect(res.body.errors?.[0]?.extensions?.code).toBe('GRAPHQL_VALIDATION_FAILED');
        expect(res.body.errors[0].message).toContain('status');
        expect(res.body.data).toBeUndefined();
        expect(await countRows('tools_file_storage', id)).toBe(0);
      });

      it('update input rejects status and the stored status is unchanged', async () => {
        const { id } = await createFileStorage('status-update');

        const res = await graphql(`mutation {
          toolsUpdateFileStorageById(payload: { id: "${id}", status: VERIFIED }) { id }
        }`);

        expect(res.body.errors?.[0]?.extensions?.code).toBe('GRAPHQL_VALIDATION_FAILED');
        expect(res.body.errors[0].message).toContain('status');
        expect((await storedFileStorage(id)).status).toBe('CONFIGURED');
      });
    });

    describe('Filtering by the secret is refused', () => {
      const QUERY = `query ($query: QueryStatementInput) {
        toolsGetFileStorages(query: $query) { id }
      }`;

      const expectMaskedRejection = (body: {
        errors?: { extensions?: { originalError?: Record<string, unknown> } }[];
      }) => {
        const originalError = body.errors?.[0]?.extensions?.originalError;
        if (!originalError) {
          throw new Error('Expected body.errors[0].extensions.originalError to be defined');
        }
        expect(originalError.statusCode).toBe(403);
        expect(originalError.translation).toBe('Errors.MaskedPropertyNotQueryable');
      };

      it('a where on the secret is rejected whatever the prefix', async () => {
        await createFileStorage('where-secret');

        const bodies = [];
        for (const pattern of ['%', 'definitely-not-the-prefix-%']) {
          const res = await authed(request(app.getHttpServer()).post('/graphql'))
            .set('Content-Type', 'application/json')
            .send({
              query: QUERY,
              variables: { query: { where: { secret: { iLike: pattern } } } },
            });
          expectMaskedRejection(res.body);
          bodies.push(JSON.stringify(res.body));
        }
        // No oracle: a matching and a non-matching pattern answer byte-identically.
        expect(bodies[0]).toBe(bodies[1]);
      });

      it('an order by the secret is rejected', async () => {
        const res = await authed(request(app.getHttpServer()).post('/graphql'))
          .set('Content-Type', 'application/json')
          .send({
            query: QUERY,
            variables: { query: { order: [{ field: 'secret', dir: 'asc' }] } },
          });

        expectMaskedRejection(res.body);
      });
    });
  });

  describe('legal-entity link', () => {
    it('A legal entity stores the file storage it archives to', async () => {
      const { id: fileStorageId } = await createFileStorage('link');
      const legalEntity = legalEntityBody('link', fileStorageId);

      const res = await createLegalEntity(legalEntity);

      expect(res.status).toBe(201);
      const stored = await db.execute<{ archive_file_storage_id: string | null }>(
        sql`SELECT archive_file_storage_id FROM business_partner_portal_legal_entity WHERE id = ${legalEntity.id}`,
      );
      expect(stored.rows).toEqual([{ archive_file_storage_id: fileStorageId }]);
    });

    it('Updating a legal entity stores the file storage it archives to', async () => {
      const { id: fileStorageId } = await createFileStorage('link-update');
      const legalEntity = legalEntityBody('link-update');
      expect((await createLegalEntity(legalEntity)).status).toBe(201);

      const res = await authed(
        request(app.getHttpServer()).put('/business-partner-portal/legal-entity/update'),
      ).send({ id: legalEntity.id, archiveFileStorageId: fileStorageId });

      expect(res.status).toBe(200);
      const stored = await db.execute<{ archive_file_storage_id: string | null }>(
        sql`SELECT archive_file_storage_id FROM business_partner_portal_legal_entity WHERE id = ${legalEntity.id}`,
      );
      expect(stored.rows).toEqual([{ archive_file_storage_id: fileStorageId }]);
    });

    it('A legal entity without file storage stores NULL', async () => {
      const legalEntity = legalEntityBody('no-link');

      expect((await createLegalEntity(legalEntity)).status).toBe(201);

      const stored = await db.execute<{ archive_file_storage_id: string | null }>(
        sql`SELECT archive_file_storage_id FROM business_partner_portal_legal_entity WHERE id = ${legalEntity.id}`,
      );
      expect(stored.rows).toEqual([{ archive_file_storage_id: null }]);
    });

    it('One file storage is shared by two legal entities', async () => {
      const { id: fileStorageId } = await createFileStorage('shared');
      const legalEntityA = legalEntityBody('shared-a', fileStorageId);
      const legalEntityB = legalEntityBody('shared-b', fileStorageId);

      expect((await createLegalEntity(legalEntityA)).status).toBe(201);
      expect((await createLegalEntity(legalEntityB)).status).toBe(201);

      const stored = await db.execute<{ n: number }>(
        sql`SELECT COUNT(*)::int AS n FROM business_partner_portal_legal_entity WHERE archive_file_storage_id = ${fileStorageId}`,
      );
      expect(stored.rows[0].n).toBe(2);
    });

    // The FK error (23503) is not mapped to a handled response, same as any FK column: only
    // "rejected, nothing written" is asserted, never a specific status.
    it('A legal entity cannot reference a file storage that does not exist (create): rejected and nothing is written', async () => {
      const body = legalEntityBody('missing-create', randomUUID());

      const res = await createLegalEntity(body);

      expect(res.status).toBeGreaterThanOrEqual(400);
      expect(await countRows('business_partner_portal_legal_entity', body.id)).toBe(0);
    });

    it('A legal entity cannot reference a file storage that does not exist (update): rejected and the link is unchanged', async () => {
      const legalEntity = legalEntityBody('missing-update');
      expect((await createLegalEntity(legalEntity)).status).toBe(201);

      const res = await authed(
        request(app.getHttpServer()).put('/business-partner-portal/legal-entity/update'),
      ).send({ id: legalEntity.id, archiveFileStorageId: randomUUID() });

      expect(res.status).toBeGreaterThanOrEqual(400);
      const stored = await db.execute<{ archive_file_storage_id: string | null }>(
        sql`SELECT archive_file_storage_id FROM business_partner_portal_legal_entity WHERE id = ${legalEntity.id}`,
      );
      expect(stored.rows).toEqual([{ archive_file_storage_id: null }]);
    });
  });

  describe('deletion', () => {
    it('A file storage a legal entity uses cannot be deleted: 409 tools.error.fileStorageInUse, nothing changes', async () => {
      const { id: fileStorageId } = await createFileStorage('in-use');
      const legalEntity = legalEntityBody('in-use', fileStorageId);
      expect((await createLegalEntity(legalEntity)).status).toBe(201);

      const res = await authed(
        request(app.getHttpServer()).delete(`/tools/file-storage/delete/${fileStorageId}`),
      );

      expect(res.status).toBe(409);
      expect(res.body.translation).toBe('tools.error.fileStorageInUse');
      // The catalog does not know its consumers: the error never names one.
      expect(JSON.stringify(res.body)).not.toContain(legalEntity.id);
      expect(JSON.stringify(res.body)).not.toContain(legalEntity.code);

      expect(await countRows('tools_file_storage', fileStorageId)).toBe(1);
      const link = await db.execute<{ archive_file_storage_id: string }>(
        sql`SELECT archive_file_storage_id FROM business_partner_portal_legal_entity WHERE id = ${legalEntity.id}`,
      );
      expect(link.rows).toEqual([{ archive_file_storage_id: fileStorageId }]);
    });

    it('A bulk delete that includes a file storage a legal entity uses is refused: 409 and both remain', async () => {
      const { id: usedId } = await createFileStorage('bulk-used');
      const { id: freeId } = await createFileStorage('bulk-free');
      expect((await createLegalEntity(legalEntityBody('bulk-used', usedId))).status).toBe(201);

      const res = await authed(
        request(app.getHttpServer()).delete('/tools/file-storages/delete'),
      ).send({
        query: { where: { id: { in: [usedId, freeId] } } },
      });

      expect(res.status).toBe(409);
      expect(res.body.translation).toBe('tools.error.fileStorageInUse');
      expect(await countRows('tools_file_storage', usedId)).toBe(1);
      expect(await countRows('tools_file_storage', freeId)).toBe(1);
    });

    it('An unused file storage is deleted', async () => {
      const { id } = await createFileStorage('unused');
      expect(await countRows('tools_file_storage', id)).toBe(1);

      const res = await authed(
        request(app.getHttpServer()).delete(`/tools/file-storage/delete/${id}`),
      );

      expect(res.status).toBeLessThan(300);
      expect(await countRows('tools_file_storage', id)).toBe(0);
    });
  });
});
