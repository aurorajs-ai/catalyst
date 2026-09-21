/**
 * E2E — country relation on `common/administrative-area-level-1`.
 *
 * `commonCountry` has no `name` column: the translated name lives in the `commonCountryI18n`
 * companion table. Only country's own read path merges it in: its handlers add the
 * language-filtered `countryI18n` relation (`coreAddI18nConstraintService.add`), and its services'
 * `flattenI18n` copies that single companion row onto the response. A GENERIC eager-loaded
 * relation — like the `country` relation `administrativeAreaLevel1` declares — runs neither step,
 * so it returns the bare `common_country` row: `name` is absent no matter how many translations
 * exist, while `iso3166Alpha2` (a real column on `common_country` itself) resolves correctly. Any
 * list column that needs a country label through a generic relation must read a real column,
 * never `name`.
 *
 * This test proves the gap discriminately, through a REAL fully-booted `AppModule` and a REAL
 * GraphQL resolver (never a mock of the relation-loading pipeline): it seeds a `commonCountryI18n`
 * row so the fixture country DOES have a translated name, then shows (a) country's own
 * `commonFindCountryById` query returns that name (positive control — the translation exists and
 * is reachable, so a missing name cannot explain the null below), and (b) the SAME country reached
 * through `administrativeAreaLevel1`'s generic `country` relation still comes back with
 * `name: null` and `iso3166Alpha2` populated.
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

const ADMINISTRATIVE_AREA_LEVEL_1_GET_PERMISSION = 'common.administrativeAreaLevel1.get';
const COUNTRY_GET_PERMISSION = 'common.country.get';

// No Content-Language header is sent below, so `coreAddI18nConstraintService.add()` resolves the
// APP_FALLBACK_LANG ('es', see `.env`) against the `common/langs` cache, which the JSON lang
// adapter fills from `coreLangs` at bootstrap — the same list read here, so the ids match.
const FALLBACK_LANG_ID = coreLangs.find((lang) => lang.iso6392 === 'es')!.id;

describe('common/administrative-area-level-1 — country relation (e2e)', () => {
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let jwtSigner: IJwtSigner;
  let tmpKeysDir: string;

  const READER_ID = randomUUID();
  const COUNTRY_ID = randomUUID();
  const COUNTRY_I18N_ID = randomUUID();
  const AREA_ID = randomUUID();
  const SUFFIX = randomUUID().slice(0, 8);
  const COUNTRY_NAME = `E2E Test Country ${SUFFIX}`;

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
    await app.init();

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

    // The translated name lives ONLY in this companion table, written in the language the request
    // resolves to (see FALLBACK_LANG_ID above).
    await db.execute(sql`
      INSERT INTO common_country_i18n (id, country_id, lang_id, name, slug, created_at)
      VALUES (${COUNTRY_I18N_ID}, ${COUNTRY_ID}, ${FALLBACK_LANG_ID}, ${COUNTRY_NAME}, ${`e2e-test-country-${SUFFIX}`}, NOW())
    `);

    await db.execute(sql`
      INSERT INTO common_administrative_area_level_1 (id, country_id, code, name, slug, created_at)
      VALUES (${AREA_ID}, ${COUNTRY_ID}, ${`Z${SUFFIX.slice(0, 7)}`}, 'E2E Test Area', ${`e2e-test-area-${SUFFIX}`}, NOW())
    `);

    readerToken = (await jwtSigner.signAccess({ aci: READER_ID })).token;
  }, 60_000);

  afterAll(async () => {
    if (db) {
      await db.execute(sql`DELETE FROM common_administrative_area_level_1 WHERE id = ${AREA_ID}`);
      await db.execute(sql`DELETE FROM common_country_i18n WHERE id = ${COUNTRY_I18N_ID}`);
      await db.execute(sql`DELETE FROM common_country WHERE id = ${COUNTRY_ID}`);
      await db.execute(sql`DELETE FROM iam_account WHERE id = ${READER_ID}`);
    }
    delete process.env.OAUTH_STRATEGY;
    delete process.env.OAUTH_PRIVATE_KEY_PATH;
    delete process.env.OAUTH_PUBLIC_KEY_PATH;
    rmSync(tmpKeysDir, { recursive: true, force: true });
    await app?.close();
  }, 30_000);

  it('positive control: the country read endpoint DOES merge the translated name', async () => {
    const QUERY = `query ($id: ID) {
      commonFindCountryById(id: $id) { id name }
    }`;

    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${readerToken}`)
      .set('Content-Type', 'application/json')
      .send({ query: QUERY, variables: { id: COUNTRY_ID } })
      .expect(200);

    expect(res.body.errors).toBeUndefined();
    expect(res.body.data.commonFindCountryById).toEqual({ id: COUNTRY_ID, name: COUNTRY_NAME });
  });

  it('eager-loads the country relation with a real column (iso3166Alpha2) but NOT `name`', async () => {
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
      .send({
        query: QUERY,
        variables: {
          query: {
            where: { id: { eq: AREA_ID } },
            relations: { country: true },
          },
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
    // A real column on `common_country` itself — populated correctly through the generic
    // eager-loaded relation.
    expect(country.iso3166Alpha2).toBe(`Z${SUFFIX.slice(0, 1)}`);
    // `name` lives in the i18n companion table and a translation DOES exist (the positive
    // control above proves it): still null here, because the generic relation never merges it.
    expect(country.name == null).toBe(true);
  });
});
