/**
 * E2E — the in-app manual search (`manualSearch`, `manualReportSearchNoClick`).
 *
 *   - Both reject a request without a token (401 in the GraphQL error).
 *   - An inflected form of a word finds the section that holds the word.
 *   - A section whose screen permission the principal lacks is never returned, however well it matches.
 *
 * Same fully-booted AppModule + ephemeral RSA keypair + real Drizzle pattern as
 * `manual-permission-filtering.e2e-spec.ts`. The manual is a fixture written to a temporary directory
 * that replaces `MANUAL_ASSETS_DIR`; the real search engine indexes it at application bootstrap.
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

const ACCOUNT_PERMISSION = 'e2e.manual.search.account.get';
const ROLE_PERMISSION = 'e2e.manual.search.role.get';

const fixtureIndex: ManualIndexRecord[] = [
  {
    id: 'welcome',
    title: 'Bienvenida',
    route: null,
    permission: null,
    sectionIds: ['welcome#a'],
    tour: null,
    actions: [],
  },
  {
    id: 'accounts',
    title: 'Cuentas',
    route: '/accounts',
    permission: ACCOUNT_PERMISSION,
    sectionIds: ['accounts#a'],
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

const section = (
  id: string,
  chapterId: string,
  permission: string | null,
  route: string | null,
  title: string,
  text: string,
) => ({
  id,
  chapterId,
  route,
  permission,
  actions: [],
  links: [],
  navPath: [],
  title,
  html: `<p>${text}</p>`,
  text,
});

// The accounts text only has «bloquean» / «cuentas», so the query «bloquear cuenta» matches it
// through stemming alone. Each chapter owns words the others lack.
const fixtureSections: ManualSectionRecord[] = [
  section('welcome#a', 'welcome', null, null, 'Bienvenida', 'Este manual explica cada pantalla.'),
  section(
    'accounts#a',
    'accounts',
    ACCOUNT_PERMISSION,
    '/accounts',
    'Bloqueo de cuentas',
    'Tras varios intentos fallidos se bloquean las cuentas del usuario durante diez minutos.',
  ),
  section(
    'roles#a',
    'roles',
    ROLE_PERMISSION,
    '/roles',
    'Agrupación',
    'Un administrador agrupa privilegios en conjuntos reutilizables.',
  ),
];

const SEARCH_QUERY = `query ($lang: String!, $query: String!) {
  manualSearch(lang: $lang, query: $query) { id chapterId title route excerpt }
}`;
const NO_CLICK_MUTATION = `mutation ($lang: String!, $query: String!) {
  manualReportSearchNoClick(lang: $lang, query: $query)
}`;

const searchIds = (res: { body: { data: { manualSearch: { id: string }[] } } }): string[] =>
  res.body.data.manualSearch.map((hit) => hit.id);

describe('in-app manual search (e2e)', () => {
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
        ${id}, 'USER', ${`e2e-manual-search-${id}@test.local`}, ${`e2e-manual-search-${id}`},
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

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-manual-search-keys-'));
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

    manualDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-manual-search-assets-'));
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
    it('manualSearch answers 401', async () => {
      const res = await graphql(SEARCH_QUERY, { lang: 'es', query: 'bloquear cuenta' });

      expect(res.body.data?.manualSearch).toBeFalsy();
      expect(res.body.errors?.[0]?.extensions?.originalError?.statusCode).toBe(401);
    });

    it('manualReportSearchNoClick answers 401', async () => {
      const res = await graphql(NO_CLICK_MUTATION, { lang: 'es', query: 'bloquear cuenta' });

      expect(res.body.data?.manualReportSearchNoClick).toBeFalsy();
      expect(res.body.errors?.[0]?.extensions?.originalError?.statusCode).toBe(401);
    });
  });

  describe('manualSearch', () => {
    it('finds the section that holds an inflected form of the searched words', async () => {
      const res = await graphql(
        SEARCH_QUERY,
        { lang: 'es', query: 'bloquear cuenta' },
        accountReaderToken,
      );

      expect(res.body.errors).toBeUndefined();
      expect(res.body.data.manualSearch).toEqual([
        expect.objectContaining({
          id: 'accounts#a',
          chapterId: 'accounts',
          title: 'Bloqueo de cuentas',
          route: '/accounts',
          excerpt: expect.stringContaining('bloquean'),
        }),
      ]);
    });

    it('returns nothing for the same query when the account lacks the screen permission', async () => {
      const res = await graphql(
        SEARCH_QUERY,
        { lang: 'es', query: 'bloquear cuenta' },
        noPermissionToken,
      );

      expect(res.body.errors).toBeUndefined();
      expect(res.body.data.manualSearch).toEqual([]);
    });

    it('does not return a section of another forbidden screen to an account that may read accounts', async () => {
      const res = await graphql(
        SEARCH_QUERY,
        { lang: 'es', query: 'agrupar privilegio' },
        accountReaderToken,
      );

      expect(res.body.errors).toBeUndefined();
      expect(searchIds(res)).toEqual([]);
    });

    it('still returns a general section to an account without permissions', async () => {
      const res = await graphql(
        SEARCH_QUERY,
        { lang: 'es', query: 'pantallas' },
        noPermissionToken,
      );

      expect(searchIds(res)).toEqual(['welcome#a']);
    });

    it('is empty for a language without a manual', async () => {
      const res = await graphql(
        SEARCH_QUERY,
        { lang: 'fr', query: 'bloquear cuenta' },
        accountReaderToken,
      );

      expect(res.body.errors).toBeUndefined();
      expect(res.body.data.manualSearch).toEqual([]);
    });
  });

  describe('manualReportSearchNoClick', () => {
    it('answers true to an authenticated account', async () => {
      const res = await graphql(
        NO_CLICK_MUTATION,
        { lang: 'es', query: 'bloquear cuenta' },
        noPermissionToken,
      );

      expect(res.body.errors).toBeUndefined();
      expect(res.body.data.manualReportSearchNoClick).toBe(true);
    });
  });
});
