/**
 * E2E — cross-BC search and sort by `country.name` on `business-partner-portal/legal-entity` (M4).
 *
 * `legalEntity.country` is a CROSS-BC relation (`business-partner-portal` → `common`), declared only
 * in the merged cross-BC relations config (see `legal-entity-country-relation.e2e-spec.ts`, T-182,
 * for the nested-load premise this spec builds on). This spec asserts the FINAL desired behaviour:
 * search and sort by `country.name` in the request language, through the cross-BC relation, with
 * `mailboxCredentials` (BR-BPP-LEGAL-ENTITY-002) still masked on every row. It stays RED until group
 * 7 of `tasks.md` regenerates the read handlers.
 *
 * The cross-BC probe is the D-C premise applied to a `where` (not a `relations` load, already proven
 * by T-182's own M2 probe): a hand-written companion EXISTS filter
 * (`where: { country: { countryI18n: { name, langId } } }`) must execute today, cross-BC, with no
 * error. If it does not, task 1.5 is a STOP gate on the whole change.
 */

import { BOOTSTRAP_OAUTH_CLIENT_ID } from '@api/o-auth/o-auth-bootstrap.seeder.js';
import { JWT_SIGNER, type IJwtSigner } from '@aurora/modules/authentication/domain/ports/index.js';
import { coreLangs } from '@aurora/modules/lang/index.js';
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
import type { App } from 'supertest/types';
import { AppModule } from '../../../src/app.module.js';
import {
  createAccessTokenFixture,
  deleteAccessTokenFixtures,
} from '../authentication/authentication-access-token.fixture.js';

const LEGAL_ENTITY_GET_PERMISSION = 'businessPartnerPortal.legalEntity.get';

const EN_LANG_ID = coreLangs.find((lang) => lang.iso6392 === 'en')!.id;
const FALLBACK_LANG_ID = coreLangs.find((lang) => lang.iso6392 === 'es')!.id;

describe('business-partner-portal/legal-entity — search and sort by country.name (e2e, M4, cross-BC)', () => {
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let jwtSigner: IJwtSigner;
  let tmpKeysDir: string;

  const READER_ID = randomUUID();
  const SUFFIX = randomUUID().slice(0, 8);

  // Two countries so the sort case has something to reorder: en-ascending puts ALPHA_COUNTRY
  // before BETA_COUNTRY. A second (fallback) language is seeded with DIFFERENT names whose
  // ascending order is REVERSED vs. the en names — a rewrite that ignores `Content-Language` (or
  // picks the wrong translation row) flips the order or the displayed name, so the combined
  // request below is not tautological.
  const ALPHA_COUNTRY_ID = randomUUID();
  const BETA_COUNTRY_ID = randomUUID();
  const ALPHA_I18N_ID = randomUUID();
  const BETA_I18N_ID = randomUUID();
  const ALPHA_I18N_ID_ES = randomUUID();
  const BETA_I18N_ID_ES = randomUUID();
  const ALPHA_COUNTRY_NAME_EN = `Alpha_${SUFFIX}`;
  const BETA_COUNTRY_NAME_EN = `Beta_${SUFFIX}`;
  // 'Zulu' > 'Yankee' alphabetically — ES ascending order is BETA then ALPHA, reversed vs. EN.
  const ALPHA_COUNTRY_NAME_ES = `Zulu_${SUFFIX}`;
  const BETA_COUNTRY_NAME_ES = `Yankee_${SUFFIX}`;

  const LEGAL_ENTITY_ALPHA_ID = randomUUID();
  const LEGAL_ENTITY_BETA_ID = randomUUID();
  const MAILBOX_CREDENTIALS_CIPHERTEXT = `e2e-ciphertext-${SUFFIX}`;

  const LEGAL_ENTITY_IDS = [LEGAL_ENTITY_ALPHA_ID, LEGAL_ENTITY_BETA_ID];
  const EN_ORDER = [LEGAL_ENTITY_ALPHA_ID, LEGAL_ENTITY_BETA_ID];

  let readerToken: string;

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-legal-entity-country-search-sort-keys-'));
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
    await app.init();

    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });
    jwtSigner = moduleRef.get(JWT_SIGNER, { strict: false });

    const dPermissions = JSON.stringify({ all: [LEGAL_ENTITY_GET_PERMISSION] });
    await db.execute(sql`
      INSERT INTO iam_account (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
      VALUES (
        ${READER_ID}, 'USER', ${`e2e-legal-entity-search-sort-${READER_ID}@test.local`}, ${`e2e-legal-entity-search-sort-${READER_ID}`},
        true, ${BOOTSTRAP_OAUTH_CLIENT_ID}, ARRAY[]::varchar[], ${dPermissions}::jsonb,
        ARRAY[]::uuid[], NOW()
      )
    `);

    await db.execute(sql`
      INSERT INTO common_country (id, iso_3166_alpha_2, iso_3166_alpha_3, iso_3166_numeric, created_at)
      VALUES (${ALPHA_COUNTRY_ID}, ${`Y${SUFFIX.slice(0, 1)}`}, ${`Y${SUFFIX.slice(0, 2)}`}, '994', NOW())
    `);
    await db.execute(sql`
      INSERT INTO common_country (id, iso_3166_alpha_2, iso_3166_alpha_3, iso_3166_numeric, created_at)
      VALUES (${BETA_COUNTRY_ID}, ${`Z${SUFFIX.slice(0, 1)}`}, ${`Z${SUFFIX.slice(0, 2)}`}, '995', NOW())
    `);
    await db.execute(sql`
      INSERT INTO common_country_i18n (id, country_id, lang_id, name, slug, created_at)
      VALUES (${ALPHA_I18N_ID}, ${ALPHA_COUNTRY_ID}, ${EN_LANG_ID}, ${ALPHA_COUNTRY_NAME_EN}, ${`e2e-legal-country-alpha-en-${SUFFIX}`}, NOW())
    `);
    await db.execute(sql`
      INSERT INTO common_country_i18n (id, country_id, lang_id, name, slug, created_at)
      VALUES (${BETA_I18N_ID}, ${BETA_COUNTRY_ID}, ${EN_LANG_ID}, ${BETA_COUNTRY_NAME_EN}, ${`e2e-legal-country-beta-en-${SUFFIX}`}, NOW())
    `);
    await db.execute(sql`
      INSERT INTO common_country_i18n (id, country_id, lang_id, name, slug, created_at)
      VALUES (${ALPHA_I18N_ID_ES}, ${ALPHA_COUNTRY_ID}, ${FALLBACK_LANG_ID}, ${ALPHA_COUNTRY_NAME_ES}, ${`e2e-legal-country-alpha-es-${SUFFIX}`}, NOW())
    `);
    await db.execute(sql`
      INSERT INTO common_country_i18n (id, country_id, lang_id, name, slug, created_at)
      VALUES (${BETA_I18N_ID_ES}, ${BETA_COUNTRY_ID}, ${FALLBACK_LANG_ID}, ${BETA_COUNTRY_NAME_ES}, ${`e2e-legal-country-beta-es-${SUFFIX}`}, NOW())
    `);

    // `mailboxCredentials` persisted on both rows — BR-BPP-LEGAL-ENTITY-002 says it must never come
    // back on a read, search/sort-by-relation or not.
    await db.execute(sql`
      INSERT INTO business_partner_portal_legal_entity
        (id, code, name, tin, country_id, mailbox_credentials, is_active, created_at)
      VALUES (
        ${LEGAL_ENTITY_ALPHA_ID}, ${`E2E-A-${SUFFIX}`}, 'E2E Legal Entity Alpha', ${`TIN-A-${SUFFIX}`},
        ${ALPHA_COUNTRY_ID}, ${MAILBOX_CREDENTIALS_CIPHERTEXT}, true, NOW()
      )
    `);
    await db.execute(sql`
      INSERT INTO business_partner_portal_legal_entity
        (id, code, name, tin, country_id, mailbox_credentials, is_active, created_at)
      VALUES (
        ${LEGAL_ENTITY_BETA_ID}, ${`E2E-B-${SUFFIX}`}, 'E2E Legal Entity Beta', ${`TIN-B-${SUFFIX}`},
        ${BETA_COUNTRY_ID}, ${MAILBOX_CREDENTIALS_CIPHERTEXT}, true, NOW()
      )
    `);

    readerToken = (await createAccessTokenFixture(db, jwtSigner, { accountId: READER_ID })).token;
  }, 60_000);

  afterAll(async () => {
    if (db) {
      await deleteAccessTokenFixtures(db);
      for (const id of LEGAL_ENTITY_IDS) {
        await db.execute(sql`DELETE FROM business_partner_portal_legal_entity WHERE id = ${id}`);
      }
      await db.execute(sql`DELETE FROM common_country_i18n WHERE id = ${ALPHA_I18N_ID}`);
      await db.execute(sql`DELETE FROM common_country_i18n WHERE id = ${BETA_I18N_ID}`);
      await db.execute(sql`DELETE FROM common_country_i18n WHERE id = ${ALPHA_I18N_ID_ES}`);
      await db.execute(sql`DELETE FROM common_country_i18n WHERE id = ${BETA_I18N_ID_ES}`);
      await db.execute(sql`DELETE FROM common_country WHERE id = ${ALPHA_COUNTRY_ID}`);
      await db.execute(sql`DELETE FROM common_country WHERE id = ${BETA_COUNTRY_ID}`);
      await db.execute(sql`DELETE FROM iam_account WHERE id = ${READER_ID}`);
    }
    delete process.env.OAUTH_STRATEGY;
    delete process.env.OAUTH_PRIVATE_KEY_PATH;
    delete process.env.OAUTH_PUBLIC_KEY_PATH;
    rmSync(tmpKeysDir, { recursive: true, force: true });
    await app?.close();
  }, 30_000);

  const QUERY = `query ($query: QueryStatementInput) {
    businessPartnerPortalPaginateLegalEntities(query: $query) {
      rows
      count
    }
  }`;

  const paginate = (query: unknown, contentLanguage?: string) => {
    const req = request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${readerToken}`)
      .set('Content-Type', 'application/json');
    if (contentLanguage) req.set('Content-Language', contentLanguage);
    return req.send({ query: QUERY, variables: { query } }).expect(200);
  };

  const idsOf = (rows: unknown) => (rows as Array<{ id: string }>).map((row) => row.id);

  it('search: where country.name iLike the Beta marker, Content-Language: en → only the Beta legal entity, mailboxCredentials masked', async () => {
    const res = await paginate(
      {
        where: {
          and: [{ id: { in: LEGAL_ENTITY_IDS } }, { country: { name: { iLike: '%Beta%' } } }],
        },
      },
      'en',
    );

    expect(res.body.errors).toBeUndefined();
    const pagination = res.body.data.businessPartnerPortalPaginateLegalEntities;
    expect(pagination.count).toBe(1);
    const rows = pagination.rows as Array<{ id: string; mailboxCredentials: unknown }>;
    expect(rows).toHaveLength(1);
    expect(rows[0].id).toBe(LEGAL_ENTITY_BETA_ID);
    expect(rows[0].mailboxCredentials == null).toBe(true);
  });

  it('sort: relations.country + order by country.name asc, Content-Language: en → Alpha then Beta, mailboxCredentials masked on both', async () => {
    const res = await paginate(
      {
        where: { id: { in: LEGAL_ENTITY_IDS } },
        relations: { country: true },
        order: [
          { field: 'country.name', dir: 'asc' },
          { field: 'rowId', dir: 'desc' },
        ],
      },
      'en',
    );

    expect(res.body.errors).toBeUndefined();
    const pagination = res.body.data.businessPartnerPortalPaginateLegalEntities;
    expect(pagination.count).toBe(2);
    const rows = pagination.rows as Array<{ id: string; mailboxCredentials: unknown }>;
    expect(idsOf(rows)).toEqual(EN_ORDER);
    for (const row of rows) {
      expect(row.mailboxCredentials == null).toBe(true);
    }
  });

  it('combined: where + order + relations in ONE request, Content-Language: en → language-correct match, order and displayed name, mailboxCredentials masked', async () => {
    // The `where` marker (SUFFIX) appears in BOTH languages' names, so a language-ignoring rewrite
    // would still match both rows — the ES decoy names (reversed alphabetical order vs. EN) is what
    // catches a wrong-language bug: it would flip the order or the displayed `country.name`.
    const res = await paginate(
      {
        where: {
          and: [{ id: { in: LEGAL_ENTITY_IDS } }, { country: { name: { iLike: `%${SUFFIX}%` } } }],
        },
        relations: { country: true },
        order: [
          { field: 'country.name', dir: 'asc' },
          { field: 'rowId', dir: 'desc' },
        ],
      },
      'en',
    );

    expect(res.body.errors).toBeUndefined();
    const pagination = res.body.data.businessPartnerPortalPaginateLegalEntities;
    expect(pagination.count).toBe(2);
    const rows = pagination.rows as Array<{
      id: string;
      mailboxCredentials: unknown;
      country: { name: unknown };
    }>;
    expect(idsOf(rows)).toEqual(EN_ORDER);
    expect(rows[0].country?.name).toBe(ALPHA_COUNTRY_NAME_EN);
    expect(rows[1].country?.name).toBe(BETA_COUNTRY_NAME_EN);
    for (const row of rows) {
      expect(row.mailboxCredentials == null).toBe(true);
    }
  });

  it('cross-BC probe: a hand-written companion EXISTS filter (country.countryI18n) executes with no error', async () => {
    const res = await paginate({
      where: {
        and: [
          { id: { in: LEGAL_ENTITY_IDS } },
          {
            country: {
              countryI18n: { name: { iLike: '%Beta%' }, langId: { eq: EN_LANG_ID } },
            },
          },
        ],
      },
    });

    expect(res.body.errors).toBeUndefined();
    const pagination = res.body.data.businessPartnerPortalPaginateLegalEntities;
    expect(pagination.count).toBe(1);
    expect(idsOf(pagination.rows)).toEqual([LEGAL_ENTITY_BETA_ID]);
  });
});
