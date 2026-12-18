/**
 * E2E — search by a `table`-i18n field on `common/country`'s own list (M1), plus the D-C premise
 * probe (M5).
 *
 * `commonCountry` has no `name` column: the translated name lives in the `commonCountryI18n`
 * companion table. Today (before this change) `where: { name: { iLike } } }` fails, because the DSL
 * validator accepts `name` as a field reference but `DrizzleCriteria`/RQB has no such column on the
 * root table — see `openspec/changes/i18n-table-search-and-sort/proposal.md` "Why" for the measured
 * error. This spec asserts the FINAL desired behaviour (search rewritten onto the companion, in the
 * request language) — it stays RED until group 7 of `tasks.md` regenerates the read handlers.
 *
 * The M5 probe is different: it writes the companion EXISTS filter BY HAND
 * (`where: { countryI18n: { name: {…}, langId: { eq } } }`), the shape `translateWhereClause`
 * already passes through to RQB untouched (design D-C). It must be GREEN today — if it is not, task
 * 1.5 is a STOP gate on the whole change (D-C is invalidated).
 *
 * Seeds THREE countries, each with an `es` (`APP_FALLBACK_LANG`) and an `en` translation, unique
 * names per run. Every assert is scoped to the seeded ids so a real catalog country can never leak
 * into a count.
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
import type { App } from 'supertest/types.js';
import { AppModule } from '../../../src/app.module.js';
import {
  createAccessTokenFixture,
  deleteAccessTokenFixtures,
} from '../authentication/authentication-access-token.fixture.js';

const COUNTRY_GET_PERMISSION = 'common.country.get';

const FALLBACK_LANG_ID = coreLangs.find((lang) => lang.iso6392 === 'es')!.id;
const EN_LANG_ID = coreLangs.find((lang) => lang.iso6392 === 'en')!.id;

describe('common/country — search by a table-i18n field (e2e, M1 + M5)', () => {
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let jwtSigner: IJwtSigner;
  let tmpKeysDir: string;

  const READER_ID = randomUUID();
  const SUFFIX = randomUUID().slice(0, 8);

  // Target country: carries two DISTINCT markers, one per language, so a search that matches
  // through the wrong language proves nothing by accident.
  const TARGET_ID = randomUUID();
  const TARGET_I18N_ES_ID = randomUUID();
  const TARGET_I18N_EN_ID = randomUUID();
  const TARGET_NAME_ES = `E2E Objetivo ${SUFFIX}`;
  const TARGET_NAME_EN = `E2E SearchTarget ${SUFFIX}`;
  const TARGET_ALPHA2 = `Q${SUFFIX.slice(0, 1)}`;

  // Two more seeded countries — present only to prove the count/scoping does not leak them in.
  const OTHER_B_ID = randomUUID();
  const OTHER_B_I18N_ES_ID = randomUUID();
  const OTHER_B_I18N_EN_ID = randomUUID();
  const OTHER_C_ID = randomUUID();
  const OTHER_C_I18N_ES_ID = randomUUID();
  const OTHER_C_I18N_EN_ID = randomUUID();

  const SEEDED_IDS = [TARGET_ID, OTHER_B_ID, OTHER_C_ID];

  let readerToken: string;

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-country-i18n-search-keys-'));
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

    const dPermissions = JSON.stringify({ all: [COUNTRY_GET_PERMISSION] });
    await db.execute(sql`
      INSERT INTO iam_account (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
      VALUES (
        ${READER_ID}, 'USER', ${`e2e-country-i18n-search-${READER_ID}@test.local`}, ${`e2e-country-i18n-search-${READER_ID}`},
        true, ${BOOTSTRAP_OAUTH_CLIENT_ID}, ARRAY[]::varchar[], ${dPermissions}::jsonb,
        ARRAY[]::uuid[], NOW()
      )
    `);

    await db.execute(sql`
      INSERT INTO common_country (id, iso_3166_alpha_2, iso_3166_alpha_3, iso_3166_numeric, created_at)
      VALUES (${TARGET_ID}, ${TARGET_ALPHA2}, ${`Q${SUFFIX.slice(0, 2)}`}, '971', NOW())
    `);
    await db.execute(sql`
      INSERT INTO common_country_i18n (id, country_id, lang_id, name, slug, created_at)
      VALUES (${TARGET_I18N_ES_ID}, ${TARGET_ID}, ${FALLBACK_LANG_ID}, ${TARGET_NAME_ES}, ${`e2e-country-i18n-search-target-es-${SUFFIX}`}, NOW())
    `);
    await db.execute(sql`
      INSERT INTO common_country_i18n (id, country_id, lang_id, name, slug, created_at)
      VALUES (${TARGET_I18N_EN_ID}, ${TARGET_ID}, ${EN_LANG_ID}, ${TARGET_NAME_EN}, ${`e2e-country-i18n-search-target-en-${SUFFIX}`}, NOW())
    `);

    await db.execute(sql`
      INSERT INTO common_country (id, iso_3166_alpha_2, iso_3166_alpha_3, iso_3166_numeric, created_at)
      VALUES (${OTHER_B_ID}, ${`X${SUFFIX.slice(0, 1)}`}, ${`X${SUFFIX.slice(0, 2)}`}, '972', NOW())
    `);
    await db.execute(sql`
      INSERT INTO common_country_i18n (id, country_id, lang_id, name, slug, created_at)
      VALUES (${OTHER_B_I18N_ES_ID}, ${OTHER_B_ID}, ${FALLBACK_LANG_ID}, ${`E2E Otro B ${SUFFIX}`}, ${`e2e-country-i18n-search-otherb-es-${SUFFIX}`}, NOW())
    `);
    await db.execute(sql`
      INSERT INTO common_country_i18n (id, country_id, lang_id, name, slug, created_at)
      VALUES (${OTHER_B_I18N_EN_ID}, ${OTHER_B_ID}, ${EN_LANG_ID}, ${`E2E OtherB ${SUFFIX}`}, ${`e2e-country-i18n-search-otherb-en-${SUFFIX}`}, NOW())
    `);

    await db.execute(sql`
      INSERT INTO common_country (id, iso_3166_alpha_2, iso_3166_alpha_3, iso_3166_numeric, created_at)
      VALUES (${OTHER_C_ID}, ${`K${SUFFIX.slice(0, 1)}`}, ${`K${SUFFIX.slice(0, 2)}`}, '973', NOW())
    `);
    await db.execute(sql`
      INSERT INTO common_country_i18n (id, country_id, lang_id, name, slug, created_at)
      VALUES (${OTHER_C_I18N_ES_ID}, ${OTHER_C_ID}, ${FALLBACK_LANG_ID}, ${`E2E Otro C ${SUFFIX}`}, ${`e2e-country-i18n-search-otherc-es-${SUFFIX}`}, NOW())
    `);
    await db.execute(sql`
      INSERT INTO common_country_i18n (id, country_id, lang_id, name, slug, created_at)
      VALUES (${OTHER_C_I18N_EN_ID}, ${OTHER_C_ID}, ${EN_LANG_ID}, ${`E2E OtherC ${SUFFIX}`}, ${`e2e-country-i18n-search-otherc-en-${SUFFIX}`}, NOW())
    `);

    readerToken = (await createAccessTokenFixture(db, jwtSigner, { accountId: READER_ID })).token;
  }, 60_000);

  afterAll(async () => {
    if (db) {
      await deleteAccessTokenFixtures(db);
      for (const id of [
        TARGET_I18N_ES_ID,
        TARGET_I18N_EN_ID,
        OTHER_B_I18N_ES_ID,
        OTHER_B_I18N_EN_ID,
        OTHER_C_I18N_ES_ID,
        OTHER_C_I18N_EN_ID,
      ]) {
        await db.execute(sql`DELETE FROM common_country_i18n WHERE id = ${id}`);
      }
      for (const id of SEEDED_IDS) {
        await db.execute(sql`DELETE FROM common_country WHERE id = ${id}`);
      }
      await db.execute(sql`DELETE FROM iam_account WHERE id = ${READER_ID}`);
    }
    delete process.env.OAUTH_STRATEGY;
    delete process.env.OAUTH_PRIVATE_KEY_PATH;
    delete process.env.OAUTH_PUBLIC_KEY_PATH;
    rmSync(tmpKeysDir, { recursive: true, force: true });
    await app?.close();
  }, 30_000);

  const QUERY = `query ($query: QueryStatementInput) {
    commonPaginateCountries(query: $query) {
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

  it('(a) M1: iLike on the en name, Content-Language: en → found, count = 1', async () => {
    const res = await paginate(
      {
        where: {
          and: [{ id: { in: SEEDED_IDS } }, { name: { iLike: `%${TARGET_NAME_EN.slice(4)}%` } }],
        },
      },
      'en',
    );

    expect(res.body.errors).toBeUndefined();
    const pagination = res.body.data.commonPaginateCountries;
    expect(pagination.count).toBe(1);
    expect(pagination.rows).toHaveLength(1);
    expect((pagination.rows[0] as { id: string }).id).toBe(TARGET_ID);
  });

  it('(b) M1: the same en-only marker under Content-Language: es → not found', async () => {
    const res = await paginate(
      {
        where: {
          and: [{ id: { in: SEEDED_IDS } }, { name: { iLike: `%${TARGET_NAME_EN.slice(4)}%` } }],
        },
      },
      'es',
    );

    expect(res.body.errors).toBeUndefined();
    const pagination = res.body.data.commonPaginateCountries;
    expect(pagination.count).toBe(0);
    expect(pagination.rows).toHaveLength(0);
  });

  it('(c) M1: no Content-Language header, an es-only marker → found through APP_FALLBACK_LANG', async () => {
    const res = await paginate({
      where: {
        and: [{ id: { in: SEEDED_IDS } }, { name: { iLike: `%${TARGET_NAME_ES.slice(4)}%` } }],
      },
    });

    expect(res.body.errors).toBeUndefined();
    const pagination = res.body.data.commonPaginateCountries;
    expect(pagination.count).toBe(1);
    expect((pagination.rows[0] as { id: string }).id).toBe(TARGET_ID);
  });

  it('(d) M1: Content-Language: * → found once, whichever translation matched', async () => {
    const res = await paginate(
      {
        where: {
          and: [{ id: { in: SEEDED_IDS } }, { name: { iLike: `%${TARGET_NAME_EN.slice(4)}%` } }],
        },
      },
      '*',
    );

    expect(res.body.errors).toBeUndefined();
    const pagination = res.body.data.commonPaginateCountries;
    expect(pagination.count).toBe(1);
    expect(pagination.rows).toHaveLength(1);
  });

  it('(e) M1: the predicate inside `or`, next to iso3166Alpha2 → matches through name, no error', async () => {
    const res = await paginate(
      {
        where: {
          and: [
            { id: { in: SEEDED_IDS } },
            {
              or: [
                { name: { iLike: `%${TARGET_NAME_EN.slice(4)}%` } },
                { iso3166Alpha2: { eq: 'ZZ' } },
              ],
            },
          ],
        },
      },
      'en',
    );

    expect(res.body.errors).toBeUndefined();
    const pagination = res.body.data.commonPaginateCountries;
    expect(pagination.count).toBe(1);
    expect((pagination.rows[0] as { id: string }).id).toBe(TARGET_ID);
  });

  it('M5 probe (D-C premise): a hand-written companion EXISTS filter executes on rows and count', async () => {
    const res = await paginate({
      where: {
        and: [
          { id: { in: SEEDED_IDS } },
          {
            countryI18n: {
              name: { iLike: `%${TARGET_NAME_EN.slice(4)}%` },
              langId: { eq: EN_LANG_ID },
            },
          },
        ],
      },
    });

    expect(res.body.errors).toBeUndefined();
    const pagination = res.body.data.commonPaginateCountries;
    expect(pagination.count).toBe(1);
    expect(pagination.rows).toHaveLength(1);
    expect((pagination.rows[0] as { id: string }).id).toBe(TARGET_ID);
  });
});
