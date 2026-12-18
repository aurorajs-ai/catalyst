/**
 * E2E — country relation on `common/administrative-area-level-1`.
 *
 * `commonCountry` has no `name` column: the translated name lives in the `commonCountryI18n`
 * companion table. The read handlers of a module with a cardinality-one relation into a
 * `table`-i18n target request that target's language-filtered companion row and flatten it onto
 * the related sub-record, but only when the client already requested the relation.
 *
 * This test proves the target contract through a REAL fully-booted `AppModule` and REAL GraphQL
 * resolvers (never a mock of the relation-loading pipeline). It seeds one country with TWO
 * `common_country_i18n` rows (`es` = `APP_FALLBACK_LANG`, and `en`) and asserts:
 *
 * (a) `Content-Language: en` → `country.name` is the `en` translation.
 * (b) no header → `country.name` is the `es` (fallback) translation.
 * (c) `country.iso3166Alpha2` (a real column of `common_country`) always resolves.
 * (d) `commonFindCountryById` positive control — the country's own read path already translates.
 * (e) a `Content-Language` with no translation row → `country.name` is `null`.
 * (f) `country` not requested → the relation is not loaded.
 * (g) a `countryId` that matches no country → `country` is `null` and the request succeeds.
 *
 * Covers `commonGetAdministrativeAreasLevel1`, `commonPaginateAdministrativeAreasLevel1`, and
 * `commonFindAdministrativeAreaLevel1ById` (via `constraint.relations.country`).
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

// `APP_FALLBACK_LANG` in `.env` is 'es'. `coreAddI18nConstraintService.add()` resolves it
// server-side when no (or an unknown) Content-Language header is sent.
const FALLBACK_LANG_ID = coreLangs.find((lang) => lang.iso6392 === 'es')!.id;
const EN_LANG_ID = coreLangs.find((lang) => lang.iso6392 === 'en')!.id;
// Present in `coreLangs` (a real, recognized language) but no `common_country_i18n` row is ever
// seeded for it — proves the missing-translation path is a valid-but-absent row, not an unknown
// language falling back to APP_FALLBACK_LANG.
const NO_TRANSLATION_LANG = 'fr';

describe('common/administrative-area-level-1 — country relation (e2e)', () => {
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let jwtSigner: IJwtSigner;
  let tmpKeysDir: string;

  const READER_ID = randomUUID();
  const COUNTRY_ID = randomUUID();
  const COUNTRY_I18N_ES_ID = randomUUID();
  const COUNTRY_I18N_EN_ID = randomUUID();
  const AREA_ID = randomUUID();
  // `country_id` is `notNull` but `avoidConstraint: true` (no physical FK) — this UUID never
  // matches a `common_country` row, so the relation's LEFT JOIN LATERAL yields no match.
  const ORPHAN_COUNTRY_ID = randomUUID();
  const ORPHAN_AREA_ID = randomUUID();
  const SUFFIX = randomUUID().slice(0, 8);
  const COUNTRY_NAME_ES = `E2E Pais ${SUFFIX}`;
  const COUNTRY_NAME_EN = `E2E Country ${SUFFIX}`;

  let readerToken: string;

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-admin-area-country-relation-keys-'));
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
        ${READER_ID}, 'USER', ${`e2e-admin-area-${READER_ID}@test.local`}, ${`e2e-admin-area-${READER_ID}`},
        true, ${BOOTSTRAP_OAUTH_CLIENT_ID}, ARRAY[]::varchar[], ${dPermissions}::jsonb,
        ARRAY[]::uuid[], NOW()
      )
    `);

    await db.execute(sql`
      INSERT INTO common_country (id, iso_3166_alpha_2, iso_3166_alpha_3, iso_3166_numeric, created_at)
      VALUES (${COUNTRY_ID}, ${`Z${SUFFIX.slice(0, 1)}`}, ${`Z${SUFFIX.slice(0, 2)}`}, '999', NOW())
    `);

    // TWO translations of the same country — the language-filtered nested load must pick the one
    // matching the request's Content-Language (or fall back to APP_FALLBACK_LANG), never both.
    await db.execute(sql`
      INSERT INTO common_country_i18n (id, country_id, lang_id, name, slug, created_at)
      VALUES (${COUNTRY_I18N_ES_ID}, ${COUNTRY_ID}, ${FALLBACK_LANG_ID}, ${COUNTRY_NAME_ES}, ${`e2e-test-country-es-${SUFFIX}`}, NOW())
    `);
    await db.execute(sql`
      INSERT INTO common_country_i18n (id, country_id, lang_id, name, slug, created_at)
      VALUES (${COUNTRY_I18N_EN_ID}, ${COUNTRY_ID}, ${EN_LANG_ID}, ${COUNTRY_NAME_EN}, ${`e2e-test-country-en-${SUFFIX}`}, NOW())
    `);

    await db.execute(sql`
      INSERT INTO common_administrative_area_level_1 (id, country_id, code, name, slug, created_at)
      VALUES (${AREA_ID}, ${COUNTRY_ID}, ${`Z${SUFFIX.slice(0, 7)}`}, 'E2E Test Area', ${`e2e-test-area-${SUFFIX}`}, NOW())
    `);

    // No matching `common_country` row for `ORPHAN_COUNTRY_ID` — `avoidConstraint: true` on the
    // relation means the insert succeeds despite the dangling reference.
    await db.execute(sql`
      INSERT INTO common_administrative_area_level_1 (id, country_id, code, name, slug, created_at)
      VALUES (${ORPHAN_AREA_ID}, ${ORPHAN_COUNTRY_ID}, ${`Y${SUFFIX.slice(0, 7)}`}, 'E2E Orphan Area', ${`e2e-orphan-area-${SUFFIX}`}, NOW())
    `);

    readerToken = (await createAccessTokenFixture(db, jwtSigner, { accountId: READER_ID })).token;
  }, 60_000);

  afterAll(async () => {
    if (db) {
      await deleteAccessTokenFixtures(db);
      await db.execute(sql`DELETE FROM common_administrative_area_level_1 WHERE id = ${AREA_ID}`);
      await db.execute(
        sql`DELETE FROM common_administrative_area_level_1 WHERE id = ${ORPHAN_AREA_ID}`,
      );
      await db.execute(sql`DELETE FROM common_country_i18n WHERE id = ${COUNTRY_I18N_ES_ID}`);
      await db.execute(sql`DELETE FROM common_country_i18n WHERE id = ${COUNTRY_I18N_EN_ID}`);
      await db.execute(sql`DELETE FROM common_country WHERE id = ${COUNTRY_ID}`);
      await db.execute(sql`DELETE FROM iam_account WHERE id = ${READER_ID}`);
    }
    delete process.env.OAUTH_STRATEGY;
    delete process.env.OAUTH_PRIVATE_KEY_PATH;
    delete process.env.OAUTH_PUBLIC_KEY_PATH;
    rmSync(tmpKeysDir, { recursive: true, force: true });
    await app?.close();
  }, 30_000);

  it('positive control: the country read endpoint DOES merge the translated name (en)', async () => {
    const QUERY = `query ($id: ID) {
      commonFindCountryById(id: $id) { id name }
    }`;

    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${readerToken}`)
      .set('Content-Type', 'application/json')
      .set('Content-Language', 'en')
      .send({ query: QUERY, variables: { id: COUNTRY_ID } })
      .expect(200);

    expect(res.body.errors).toBeUndefined();
    expect(res.body.data.commonFindCountryById).toEqual({ id: COUNTRY_ID, name: COUNTRY_NAME_EN });
  });

  it('commonGetAdministrativeAreasLevel1: requested country relation resolves the translated name in the request language', async () => {
    const QUERY = `query ($query: QueryStatementInput) {
      commonGetAdministrativeAreasLevel1(query: $query) {
        id
        countryId
        country { id iso3166Alpha2 name }
      }
    }`;

    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${readerToken}`)
      .set('Content-Type', 'application/json')
      .set('Content-Language', 'en')
      .send({
        query: QUERY,
        variables: {
          query: { where: { id: { eq: AREA_ID } }, relations: { country: true } },
        },
      })
      .expect(200);

    expect(res.body.errors).toBeUndefined();

    const rows = res.body.data.commonGetAdministrativeAreasLevel1 as Array<Record<string, unknown>>;
    expect(rows).toHaveLength(1);
    const [row] = rows;
    expect(row).toMatchObject({ id: AREA_ID, countryId: COUNTRY_ID });

    const country = row.country as { id: string; iso3166Alpha2: string; name: unknown };
    expect(country.id).toBe(COUNTRY_ID);
    expect(country.iso3166Alpha2).toBe(`Z${SUFFIX.slice(0, 1)}`);
    expect(country.name).toBe(COUNTRY_NAME_EN);
  });

  it('commonPaginateAdministrativeAreasLevel1: no Content-Language header falls back to APP_FALLBACK_LANG (es)', async () => {
    const QUERY = `query ($query: QueryStatementInput) {
      commonPaginateAdministrativeAreasLevel1(query: $query) {
        rows
      }
    }`;

    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${readerToken}`)
      .set('Content-Type', 'application/json')
      .send({
        query: QUERY,
        variables: {
          query: { where: { id: { eq: AREA_ID } }, relations: { country: true } },
        },
      })
      .expect(200);

    expect(res.body.errors).toBeUndefined();

    const rows = res.body.data.commonPaginateAdministrativeAreasLevel1.rows as Array<
      Record<string, unknown>
    >;
    expect(rows).toHaveLength(1);
    const [row] = rows;
    const country = row.country as { id: string; iso3166Alpha2: string; name: unknown };
    expect(country.id).toBe(COUNTRY_ID);
    expect(country.iso3166Alpha2).toBe(`Z${SUFFIX.slice(0, 1)}`);
    expect(country.name).toBe(COUNTRY_NAME_ES);
  });

  it('commonFindAdministrativeAreaLevel1ById: requested country relation via constraint resolves the translated name', async () => {
    const QUERY = `query ($id: ID, $constraint: QueryStatementInput) {
      commonFindAdministrativeAreaLevel1ById(id: $id, constraint: $constraint) {
        id
        country { id iso3166Alpha2 name }
      }
    }`;

    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${readerToken}`)
      .set('Content-Type', 'application/json')
      .set('Content-Language', 'en')
      .send({
        query: QUERY,
        variables: { id: AREA_ID, constraint: { relations: { country: true } } },
      })
      .expect(200);

    expect(res.body.errors).toBeUndefined();

    const country = res.body.data.commonFindAdministrativeAreaLevel1ById.country as {
      id: string;
      iso3166Alpha2: string;
      name: unknown;
    };
    expect(country.id).toBe(COUNTRY_ID);
    expect(country.iso3166Alpha2).toBe(`Z${SUFFIX.slice(0, 1)}`);
    expect(country.name).toBe(COUNTRY_NAME_EN);
  });

  it('commonFindAdministrativeAreaLevel1ById: requested language with no translation row resolves name as null, iso3166Alpha2 still resolves', async () => {
    // Would fail if broken: a regression that fell back to APP_FALLBACK_LANG on a MISSING
    // translation row (instead of only on an UNRECOGNIZED language) would return the `es` name
    // here instead of `null`.
    const QUERY = `query ($id: ID, $constraint: QueryStatementInput) {
      commonFindAdministrativeAreaLevel1ById(id: $id, constraint: $constraint) {
        id
        country { id iso3166Alpha2 name }
      }
    }`;

    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${readerToken}`)
      .set('Content-Type', 'application/json')
      .set('Content-Language', NO_TRANSLATION_LANG)
      .send({
        query: QUERY,
        variables: { id: AREA_ID, constraint: { relations: { country: true } } },
      })
      .expect(200);

    expect(res.body.errors).toBeUndefined();

    const country = res.body.data.commonFindAdministrativeAreaLevel1ById.country as {
      id: string;
      iso3166Alpha2: string;
      name: unknown;
    };
    expect(country.id).toBe(COUNTRY_ID);
    expect(country.iso3166Alpha2).toBe(`Z${SUFFIX.slice(0, 1)}`);
    expect(country.name).toBeNull();
  });

  it('commonPaginateAdministrativeAreasLevel1: country NOT requested in relations is not loaded', async () => {
    // Would fail if broken: an unconditional eager-load would populate `country` here even
    // though the client never asked for the relation.
    const QUERY = `query ($query: QueryStatementInput) {
      commonPaginateAdministrativeAreasLevel1(query: $query) {
        rows
      }
    }`;

    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${readerToken}`)
      .set('Content-Type', 'application/json')
      .set('Content-Language', 'en')
      .send({
        query: QUERY,
        variables: {
          query: { where: { id: { eq: AREA_ID } } },
        },
      })
      .expect(200);

    expect(res.body.errors).toBeUndefined();

    const rows = res.body.data.commonPaginateAdministrativeAreasLevel1.rows as Array<
      Record<string, unknown>
    >;
    expect(rows).toHaveLength(1);
    const [row] = rows;
    expect(row).toMatchObject({ id: AREA_ID, countryId: COUNTRY_ID });
    expect(row.country == null).toBe(true);
  });

  it('commonFindAdministrativeAreaLevel1ById: a countryId with no matching country resolves country as null, request succeeds', async () => {
    // Would fail if broken: a naive inner join, or a flatten that assumes `row.country` is
    // always present when requested, would either drop the row or throw on the dangling FK.
    const QUERY = `query ($id: ID, $constraint: QueryStatementInput) {
      commonFindAdministrativeAreaLevel1ById(id: $id, constraint: $constraint) {
        id
        countryId
        country { id iso3166Alpha2 name }
      }
    }`;

    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${readerToken}`)
      .set('Content-Type', 'application/json')
      .set('Content-Language', 'en')
      .send({
        query: QUERY,
        variables: { id: ORPHAN_AREA_ID, constraint: { relations: { country: true } } },
      })
      .expect(200);

    expect(res.body.errors).toBeUndefined();

    const result = res.body.data.commonFindAdministrativeAreaLevel1ById as {
      country: unknown;
      countryId: string;
      id: string;
    };
    expect(result.id).toBe(ORPHAN_AREA_ID);
    expect(result.countryId).toBe(ORPHAN_COUNTRY_ID);
    expect(result.country).toBeNull();
  });
});
