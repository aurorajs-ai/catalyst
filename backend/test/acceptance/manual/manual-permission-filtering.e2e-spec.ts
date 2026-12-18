/**
 * E2E — the in-app manual operations (`manualIndex`, `manualChapter`).
 *
 *   - Both reject a request without a token (401 in the GraphQL error).
 *   - `manualIndex` drops the chapters whose permission the principal lacks and keeps general ones.
 *   - `manualChapter` answers a chapter that does not exist and one the principal may not read
 *     with the same not-found error.
 *
 * Same fully-booted AppModule + ephemeral RSA keypair + real Drizzle pattern as
 * `token-masking.e2e-spec.ts`. The manual itself is a fixture written to a temporary directory
 * that replaces `MANUAL_ASSETS_DIR`; nothing is written to `src/assets/manual/`.
 */

import { BOOTSTRAP_OAUTH_CLIENT_ID } from '@api/o-auth/o-auth-bootstrap.seeder.js';
import { JWT_SIGNER, type IJwtSigner } from '@aurora/modules/authentication/domain/ports/index.js';
import type {
  ManualIndexRecord,
  ManualSectionRecord,
} from '@aurora/modules/manual/domain/index.js';
import { MANUAL_ASSETS_DIR } from '@aurora/modules/manual/index.js';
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

const ACCOUNT_PERMISSION = 'e2e.manual.account.get';
const ROLE_PERMISSION = 'e2e.manual.role.get';

const fixtureIndex: ManualIndexRecord[] = [
  {
    id: 'welcome',
    title: 'Welcome',
    route: null,
    permission: null,
    sectionIds: ['welcome#a'],
    tour: null,
    actions: [],
  },
  {
    id: 'accounts',
    title: 'Accounts',
    route: '/accounts',
    permission: ACCOUNT_PERMISSION,
    sectionIds: ['accounts#a', 'accounts#b'],
    tour: null,
    actions: [],
  },
  {
    id: 'roles',
    title: 'Roles',
    route: '/roles',
    permission: ROLE_PERMISSION,
    sectionIds: ['roles#a'],
    tour: null,
    actions: [],
  },
];

const section = (id: string, chapterId: string, permission: string | null) => ({
  id,
  chapterId,
  route: null,
  permission,
  actions: [],
  links: [],
  navPath: [],
  title: `Section ${id}`,
  html: `<p>${id}</p>`,
  text: id,
});

const fixtureSections: ManualSectionRecord[] = [
  section('welcome#a', 'welcome', null),
  section('accounts#a', 'accounts', ACCOUNT_PERMISSION),
  section('accounts#b', 'accounts', ACCOUNT_PERMISSION),
  section('roles#a', 'roles', ROLE_PERMISSION),
];

const INDEX_QUERY = `query ($lang: String!) { manualIndex(lang: $lang) { id title route } }`;
const CHAPTER_QUERY = `query ($lang: String!, $id: String!) {
  manualChapter(lang: $lang, id: $id) { id title sections { id title html } }
}`;

describe('in-app manual operations (e2e)', () => {
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let tmpKeysDir: string;
  let manualDir: string;

  const ACCOUNT_READER_ID = randomUUID(); // holds the accounts permission only
  const NO_PERMISSION_ID = randomUUID(); // authenticated, holds nothing
  let accountReaderToken: string;
  let noPermissionToken: string;

  const insertAccount = async (id: string, permissions: string[]) => {
    const dPermissions = JSON.stringify({ all: permissions });
    await db.execute(sql`
      INSERT INTO iam_account (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
      VALUES (
        ${id}, 'USER', ${`e2e-manual-${id}@test.local`}, ${`e2e-manual-${id}`},
        true, ${BOOTSTRAP_OAUTH_CLIENT_ID}, ARRAY[]::varchar[], ${dPermissions}::jsonb,
        ARRAY[]::uuid[], NOW()
      )
    `);
  };

  const graphql = (query: string, variables: object, token?: string) => {
    const req = request(app.getHttpServer()).post('/graphql');
    if (token) req.set('Authorization', `Bearer ${token}`);
    return req.set('Content-Type', 'application/json').send({ query, variables }).expect(200);
  };

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-manual-keys-'));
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

    manualDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-manual-assets-'));
    writeFileSync(join(manualDir, 'manual-index.es.json'), JSON.stringify(fixtureIndex));
    writeFileSync(join(manualDir, 'manual.es.json'), JSON.stringify(fixtureSections));

    const moduleRef: TestingModule = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(MANUAL_ASSETS_DIR)
      .useValue(manualDir)
      .compile();

    app = moduleRef.createNestApplication();
    await app.listen(0, '127.0.0.1');

    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });
    const jwtSigner: IJwtSigner = moduleRef.get(JWT_SIGNER, { strict: false });

    await insertAccount(ACCOUNT_READER_ID, [ACCOUNT_PERMISSION]);
    await insertAccount(NO_PERMISSION_ID, []);

    accountReaderToken = (
      await createAccessTokenFixture(db, jwtSigner, { accountId: ACCOUNT_READER_ID })
    ).token;
    noPermissionToken = (
      await createAccessTokenFixture(db, jwtSigner, { accountId: NO_PERMISSION_ID })
    ).token;
  }, 60_000);

  afterAll(async () => {
    if (db) {
      await deleteAccessTokenFixtures(db);
      await db.execute(
        sql`DELETE FROM iam_account WHERE id IN (${ACCOUNT_READER_ID}, ${NO_PERMISSION_ID})`,
      );
    }
    delete process.env.OAUTH_STRATEGY;
    delete process.env.OAUTH_PRIVATE_KEY_PATH;
    delete process.env.OAUTH_PUBLIC_KEY_PATH;
    rmSync(tmpKeysDir, { recursive: true, force: true });
    rmSync(manualDir, { recursive: true, force: true });
    await app?.close();
  }, 30_000);

  describe('without a token', () => {
    it('manualIndex answers 401', async () => {
      const res = await graphql(INDEX_QUERY, { lang: 'es' });

      expect(res.body.data?.manualIndex).toBeFalsy();
      expect(res.body.errors?.[0]?.extensions?.originalError?.statusCode).toBe(401);
    });

    it('manualChapter answers 401', async () => {
      const res = await graphql(CHAPTER_QUERY, { lang: 'es', id: 'welcome' });

      expect(res.body.data?.manualChapter).toBeFalsy();
      expect(res.body.errors?.[0]?.extensions?.originalError?.statusCode).toBe(401);
    });
  });

  describe('manualIndex', () => {
    it('lists the general chapter and only the chapters the account may read, in order', async () => {
      const res = await graphql(INDEX_QUERY, { lang: 'es' }, accountReaderToken);

      expect(res.body.errors).toBeUndefined();
      expect(res.body.data.manualIndex).toEqual([
        { id: 'welcome', title: 'Welcome', route: null },
        { id: 'accounts', title: 'Accounts', route: '/accounts' },
      ]);
    });

    it('lists only the general chapter for an account without permissions', async () => {
      const res = await graphql(INDEX_QUERY, { lang: 'es' }, noPermissionToken);

      expect(res.body.data.manualIndex.map((chapter: { id: string }) => chapter.id)).toEqual([
        'welcome',
      ]);
    });

    it('is empty for a language without a manual', async () => {
      const res = await graphql(INDEX_QUERY, { lang: 'fr' }, accountReaderToken);

      expect(res.body.errors).toBeUndefined();
      expect(res.body.data.manualIndex).toEqual([]);
    });
  });

  describe('manualChapter', () => {
    it('returns an allowed chapter with its sections', async () => {
      const res = await graphql(CHAPTER_QUERY, { lang: 'es', id: 'accounts' }, accountReaderToken);

      expect(res.body.errors).toBeUndefined();
      expect(res.body.data.manualChapter).toEqual({
        id: 'accounts',
        title: 'Accounts',
        sections: [
          { id: 'accounts#a', title: 'Section accounts#a', html: '<p>accounts#a</p>' },
          { id: 'accounts#b', title: 'Section accounts#b', html: '<p>accounts#b</p>' },
        ],
      });
    });

    it('answers a chapter the account may not read exactly like one that does not exist', async () => {
      const forbidden = await graphql(
        CHAPTER_QUERY,
        { lang: 'es', id: 'roles' },
        accountReaderToken,
      );
      const unknown = await graphql(CHAPTER_QUERY, { lang: 'es', id: 'nope' }, accountReaderToken);

      expect(forbidden.body.data).toBeNull();
      expect(forbidden.body.errors[0].extensions.originalError.statusCode).toBe(404);
      expect(forbidden.body.errors).toEqual(unknown.body.errors);
    });
  });
});
