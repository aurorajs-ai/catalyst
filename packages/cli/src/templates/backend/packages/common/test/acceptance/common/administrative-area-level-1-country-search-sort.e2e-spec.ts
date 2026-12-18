/**
 * E2E — search and sort by `country.name` through the relation on
 * `common/administrative-area-level-1` (M3).
 *
 * `country` is a cardinality-one relation into `common/country`, a `table`-i18n aggregate (see
 * `administrative-area-level-1-country-relation.e2e-spec.ts`, T-182, for the read-through-relation
 * contract this spec builds on). This spec asserts the FINAL desired behaviour of design D7: search
 * by `country.name` works WITHOUT requesting the relation and loads nothing; sort by `country.name`
 * REQUIRES the relation to be requested (the scope node `add()` writes), and fails loudly without
 * it. It stays RED until group 7 of `tasks.md` regenerates the read handlers.
 *
 * One area per seeded country. The `es` country-name order is A, B, C; the `en` order is C, B, A —
 * same construction as `country-i18n-sort.e2e-spec.ts` (M2), through the relation this time.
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

const ADMINISTRATIVE_AREA_LEVEL_1_GET_PERMISSION = 'common.administrativeAreaLevel1.get';
const COUNTRY_GET_PERMISSION = 'common.country.get';

const FALLBACK_LANG_ID = coreLangs.find((lang) => lang.iso6392 === 'es')!.id;
const EN_LANG_ID = coreLangs.find((lang) => lang.iso6392 === 'en')!.id;

describe('common/administrative-area-level-1 — search and sort by country.name (e2e, M3)', () => {
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let jwtSigner: IJwtSigner;
  let tmpKeysDir: string;

  const READER_ID = randomUUID();
  const SUFFIX = randomUUID().slice(0, 8);

  const COUNTRY_A_ID = randomUUID();
  const COUNTRY_B_ID = randomUUID();
  const COUNTRY_C_ID = randomUUID();
  const AREA_A_ID = randomUUID();
  const AREA_B_ID = randomUUID();
  const AREA_C_ID = randomUUID();
  const I18N_IDS = {
    aEs: randomUUID(),
    aEn: randomUUID(),
    bEs: randomUUID(),
    bEn: randomUUID(),
    cEs: randomUUID(),
    cEn: randomUUID(),
  };

  const NAMES = {
    aEs: `Aalpha_${SUFFIX}`,
    aEn: `Zalpha_${SUFFIX}`,
    bEs: `Bbeta_${SUFFIX}`,
    bEn: `Mbeta_${SUFFIX}`,
    cEs: `Cgamma_${SUFFIX}`,
    cEn: `Agamma_${SUFFIX}`,
  };

  const AREA_IDS = [AREA_A_ID, AREA_B_ID, AREA_C_ID];
  const ES_AREA_ORDER = [AREA_A_ID, AREA_B_ID, AREA_C_ID];
  const EN_AREA_ORDER = [AREA_C_ID, AREA_B_ID, AREA_A_ID];

  let readerToken: string;

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-admin-area-country-search-sort-keys-'));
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

    const dPermissions = JSON.stringify({
      all: [ADMINISTRATIVE_AREA_LEVEL_1_GET_PERMISSION, COUNTRY_GET_PERMISSION],
    });
    await db.execute(sql`
      INSERT INTO iam_account (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
      VALUES (
        ${READER_ID}, 'USER', ${`e2e-admin-area-search-sort-${READER_ID}@test.local`}, ${`e2e-admin-area-search-sort-${READER_ID}`},
        true, ${BOOTSTRAP_OAUTH_CLIENT_ID}, ARRAY[]::varchar[], ${dPermissions}::jsonb,
        ARRAY[]::uuid[], NOW()
      )
    `);

    const countries = [
      {
        id: COUNTRY_A_ID,
        alpha2: `U${SUFFIX.slice(0, 1)}`,
        alpha3: `U${SUFFIX.slice(0, 2)}`,
        numeric: '991',
      },
      {
        id: COUNTRY_B_ID,
        alpha2: `V${SUFFIX.slice(0, 1)}`,
        alpha3: `V${SUFFIX.slice(0, 2)}`,
        numeric: '992',
      },
      {
        id: COUNTRY_C_ID,
        alpha2: `W${SUFFIX.slice(0, 1)}`,
        alpha3: `W${SUFFIX.slice(0, 2)}`,
        numeric: '993',
      },
    ];
    for (const country of countries) {
      await db.execute(sql`
        INSERT INTO common_country (id, iso_3166_alpha_2, iso_3166_alpha_3, iso_3166_numeric, created_at)
        VALUES (${country.id}, ${country.alpha2}, ${country.alpha3}, ${country.numeric}, NOW())
      `);
    }

    await db.execute(sql`
      INSERT INTO common_country_i18n (id, country_id, lang_id, name, slug, created_at)
      VALUES (${I18N_IDS.aEs}, ${COUNTRY_A_ID}, ${FALLBACK_LANG_ID}, ${NAMES.aEs}, ${`e2e-admin-area-search-sort-a-es-${SUFFIX}`}, NOW())
    `);
    await db.execute(sql`
      INSERT INTO common_country_i18n (id, country_id, lang_id, name, slug, created_at)
      VALUES (${I18N_IDS.aEn}, ${COUNTRY_A_ID}, ${EN_LANG_ID}, ${NAMES.aEn}, ${`e2e-admin-area-search-sort-a-en-${SUFFIX}`}, NOW())
    `);
    await db.execute(sql`
      INSERT INTO common_country_i18n (id, country_id, lang_id, name, slug, created_at)
      VALUES (${I18N_IDS.bEs}, ${COUNTRY_B_ID}, ${FALLBACK_LANG_ID}, ${NAMES.bEs}, ${`e2e-admin-area-search-sort-b-es-${SUFFIX}`}, NOW())
    `);
    await db.execute(sql`
      INSERT INTO common_country_i18n (id, country_id, lang_id, name, slug, created_at)
      VALUES (${I18N_IDS.bEn}, ${COUNTRY_B_ID}, ${EN_LANG_ID}, ${NAMES.bEn}, ${`e2e-admin-area-search-sort-b-en-${SUFFIX}`}, NOW())
    `);
    await db.execute(sql`
      INSERT INTO common_country_i18n (id, country_id, lang_id, name, slug, created_at)
      VALUES (${I18N_IDS.cEs}, ${COUNTRY_C_ID}, ${FALLBACK_LANG_ID}, ${NAMES.cEs}, ${`e2e-admin-area-search-sort-c-es-${SUFFIX}`}, NOW())
    `);
    await db.execute(sql`
      INSERT INTO common_country_i18n (id, country_id, lang_id, name, slug, created_at)
      VALUES (${I18N_IDS.cEn}, ${COUNTRY_C_ID}, ${EN_LANG_ID}, ${NAMES.cEn}, ${`e2e-admin-area-search-sort-c-en-${SUFFIX}`}, NOW())
    `);

    await db.execute(sql`
      INSERT INTO common_administrative_area_level_1 (id, country_id, code, name, slug, created_at)
      VALUES (${AREA_A_ID}, ${COUNTRY_A_ID}, ${`A${SUFFIX.slice(0, 7)}`}, 'E2E Area A', ${`e2e-admin-area-search-sort-area-a-${SUFFIX}`}, NOW())
    `);
    await db.execute(sql`
      INSERT INTO common_administrative_area_level_1 (id, country_id, code, name, slug, created_at)
      VALUES (${AREA_B_ID}, ${COUNTRY_B_ID}, ${`B${SUFFIX.slice(0, 7)}`}, 'E2E Area B', ${`e2e-admin-area-search-sort-area-b-${SUFFIX}`}, NOW())
    `);
    await db.execute(sql`
      INSERT INTO common_administrative_area_level_1 (id, country_id, code, name, slug, created_at)
      VALUES (${AREA_C_ID}, ${COUNTRY_C_ID}, ${`C${SUFFIX.slice(0, 7)}`}, 'E2E Area C', ${`e2e-admin-area-search-sort-area-c-${SUFFIX}`}, NOW())
    `);

    readerToken = (await createAccessTokenFixture(db, jwtSigner, { accountId: READER_ID })).token;
  }, 60_000);

  afterAll(async () => {
    if (db) {
      await deleteAccessTokenFixtures(db);
      for (const id of AREA_IDS) {
        await db.execute(sql`DELETE FROM common_administrative_area_level_1 WHERE id = ${id}`);
      }
      for (const id of Object.values(I18N_IDS)) {
        await db.execute(sql`DELETE FROM common_country_i18n WHERE id = ${id}`);
      }
      for (const id of [COUNTRY_A_ID, COUNTRY_B_ID, COUNTRY_C_ID]) {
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
    commonPaginateAdministrativeAreasLevel1(query: $query) {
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

  it('(a) search: where country.name iLike the en-only marker of B, Content-Language: en, TOGETHER WITH relations: { country: true } (the exact shape the generated list sends) → only area B, country.name translated in the request language', async () => {
    const res = await paginate(
      {
        where: { and: [{ id: { in: AREA_IDS } }, { country: { name: { iLike: '%Mbeta%' } } }] },
        relations: { country: true },
      },
      'en',
    );

    expect(res.body.errors).toBeUndefined();
    const pagination = res.body.data.commonPaginateAdministrativeAreasLevel1;
    expect(pagination.count).toBe(1);
    expect(idsOf(pagination.rows)).toEqual([AREA_B_ID]);
    const [row] = pagination.rows as Array<{ country: { name: unknown } }>;
    expect(row.country?.name).toBe(NAMES.bEn);
  });

  it('(b) the same search with NO country in relations → same rows, country not loaded', async () => {
    const res = await paginate(
      { where: { and: [{ id: { in: AREA_IDS } }, { country: { name: { iLike: '%Mbeta%' } } }] } },
      'en',
    );

    expect(res.body.errors).toBeUndefined();
    const pagination = res.body.data.commonPaginateAdministrativeAreasLevel1;
    expect(idsOf(pagination.rows)).toEqual([AREA_B_ID]);
    const [row] = pagination.rows as Array<{ country: unknown }>;
    expect(row.country == null).toBe(true);
  });

  it('(c) sort: relations.country + order by country.name asc, Content-Language: en → C, B, A', async () => {
    const res = await paginate(
      {
        where: { id: { in: AREA_IDS } },
        relations: { country: true },
        order: [
          { field: 'country.name', dir: 'asc' },
          { field: 'rowId', dir: 'desc' },
        ],
      },
      'en',
    );

    expect(res.body.errors).toBeUndefined();
    const pagination = res.body.data.commonPaginateAdministrativeAreasLevel1;
    expect(pagination.count).toBe(3);
    expect(idsOf(pagination.rows)).toEqual(EN_AREA_ORDER);
  });

  it('(d) the same sort, Content-Language: es → A, B, C', async () => {
    const res = await paginate(
      {
        where: { id: { in: AREA_IDS } },
        relations: { country: true },
        order: [
          { field: 'country.name', dir: 'asc' },
          { field: 'rowId', dir: 'desc' },
        ],
      },
      'es',
    );

    expect(res.body.errors).toBeUndefined();
    const pagination = res.body.data.commonPaginateAdministrativeAreasLevel1;
    expect(idsOf(pagination.rows)).toEqual(ES_AREA_ORDER);
  });

  it('(e) sort by country.name with NO country in relations → the specific D7 loud-rejection error, not just any error', async () => {
    const res = await paginate(
      { where: { id: { in: AREA_IDS } }, order: [{ field: 'country.name', dir: 'asc' }] },
      'en',
    );

    expect(res.body.errors).toBeDefined();
    // Design D7: the sort scope is the relation node `add()` writes ONLY when `country` is
    // requested (T-182 D5) — with no `country` in `relations`,
    // `CoreAddI18nConstraintService.rewriteI18nFieldReferences` rejects the matching `order` clause
    // itself, before the statement ever reaches `DrizzleCriteria` — naming the field the CLIENT
    // sent (`country.name`) and the missing relation, never the rewritten internal companion path
    // (`country.countryI18n.name`).
    const message = res.body.errors[0].message as string;
    expect(message).toMatch(/"country\.name"/);
    expect(message).toMatch(/"country" relation/);
    expect(message).not.toMatch(/countryI18n/);
  });
});
