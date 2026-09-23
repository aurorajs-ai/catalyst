/**
 * E2E — sort by a `table`-i18n field on `common/country`'s own list (M2).
 *
 * Today (before this change) `order: [{ field: 'name' }]` fails at the SQL level: `name` is not a
 * column of `common_country`, it lives on the companion `common_country_i18n`. This spec asserts the
 * FINAL desired behaviour (design D-D: a correlated subquery on the companion, scoped by request
 * language) — it stays RED until group 7 of `tasks.md` regenerates the read handlers.
 *
 * Three countries, chosen so the `es` name order is A, B, C and the `en` name order is C, B, A —
 * the SAME three countries under two different sort outcomes proves the sort actually reads the
 * request-language translation, not a language-agnostic column.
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

const COUNTRY_GET_PERMISSION = 'common.country.get';

const FALLBACK_LANG_ID = coreLangs.find((lang) => lang.iso6392 === 'es')!.id;
const EN_LANG_ID = coreLangs.find((lang) => lang.iso6392 === 'en')!.id;

describe('common/country — sort by a table-i18n field (e2e, M2)', () => {
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let jwtSigner: IJwtSigner;
  let tmpKeysDir: string;

  const READER_ID = randomUUID();
  const SUFFIX = randomUUID().slice(0, 8);

  // `es` order (by name) is A, B, C. `en` order is C, B, A — `en` names are assigned so their
  // alphabetical order REVERSES the `es`-identity order.
  const COUNTRY_A_ID = randomUUID();
  const COUNTRY_B_ID = randomUUID();
  const COUNTRY_C_ID = randomUUID();
  const I18N_IDS = {
    aEs: randomUUID(),
    aEn: randomUUID(),
    bEs: randomUUID(),
    bEn: randomUUID(),
    cEs: randomUUID(),
    cEn: randomUUID(),
  };

  const NAMES = {
    aEs: `A_E2E_Sort_${SUFFIX}`,
    aEn: `Z_E2E_Sort_${SUFFIX}`,
    bEs: `B_E2E_Sort_${SUFFIX}`,
    bEn: `M_E2E_Sort_${SUFFIX}`,
    cEs: `C_E2E_Sort_${SUFFIX}`,
    cEn: `A_E2E_Sort_${SUFFIX}`,
  };

  const SEEDED_IDS = [COUNTRY_A_ID, COUNTRY_B_ID, COUNTRY_C_ID];
  const ES_ORDER = [COUNTRY_A_ID, COUNTRY_B_ID, COUNTRY_C_ID];
  const EN_ORDER = [COUNTRY_C_ID, COUNTRY_B_ID, COUNTRY_A_ID];

  let readerToken: string;

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-country-i18n-sort-keys-'));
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

    const dPermissions = JSON.stringify({ all: [COUNTRY_GET_PERMISSION] });
    await db.execute(sql`
      INSERT INTO iam_account (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
      VALUES (
        ${READER_ID}, 'USER', ${`e2e-country-i18n-sort-${READER_ID}@test.local`}, ${`e2e-country-i18n-sort-${READER_ID}`},
        true, ${BOOTSTRAP_OAUTH_CLIENT_ID}, ARRAY[]::varchar[], ${dPermissions}::jsonb,
        ARRAY[]::uuid[], NOW()
      )
    `);

    await db.execute(sql`
      INSERT INTO common_country (id, iso_3166_alpha_2, iso_3166_alpha_3, iso_3166_numeric, created_at)
      VALUES (${COUNTRY_A_ID}, ${`R${SUFFIX.slice(0, 1)}`}, ${`R${SUFFIX.slice(0, 2)}`}, '981', NOW())
    `);
    await db.execute(sql`
      INSERT INTO common_country (id, iso_3166_alpha_2, iso_3166_alpha_3, iso_3166_numeric, created_at)
      VALUES (${COUNTRY_B_ID}, ${`S${SUFFIX.slice(0, 1)}`}, ${`S${SUFFIX.slice(0, 2)}`}, '982', NOW())
    `);
    await db.execute(sql`
      INSERT INTO common_country (id, iso_3166_alpha_2, iso_3166_alpha_3, iso_3166_numeric, created_at)
      VALUES (${COUNTRY_C_ID}, ${`T${SUFFIX.slice(0, 1)}`}, ${`T${SUFFIX.slice(0, 2)}`}, '983', NOW())
    `);

    await db.execute(sql`
      INSERT INTO common_country_i18n (id, country_id, lang_id, name, slug, created_at)
      VALUES (${I18N_IDS.aEs}, ${COUNTRY_A_ID}, ${FALLBACK_LANG_ID}, ${NAMES.aEs}, ${`e2e-country-i18n-sort-a-es-${SUFFIX}`}, NOW())
    `);
    await db.execute(sql`
      INSERT INTO common_country_i18n (id, country_id, lang_id, name, slug, created_at)
      VALUES (${I18N_IDS.aEn}, ${COUNTRY_A_ID}, ${EN_LANG_ID}, ${NAMES.aEn}, ${`e2e-country-i18n-sort-a-en-${SUFFIX}`}, NOW())
    `);
    await db.execute(sql`
      INSERT INTO common_country_i18n (id, country_id, lang_id, name, slug, created_at)
      VALUES (${I18N_IDS.bEs}, ${COUNTRY_B_ID}, ${FALLBACK_LANG_ID}, ${NAMES.bEs}, ${`e2e-country-i18n-sort-b-es-${SUFFIX}`}, NOW())
    `);
    await db.execute(sql`
      INSERT INTO common_country_i18n (id, country_id, lang_id, name, slug, created_at)
      VALUES (${I18N_IDS.bEn}, ${COUNTRY_B_ID}, ${EN_LANG_ID}, ${NAMES.bEn}, ${`e2e-country-i18n-sort-b-en-${SUFFIX}`}, NOW())
    `);
    await db.execute(sql`
      INSERT INTO common_country_i18n (id, country_id, lang_id, name, slug, created_at)
      VALUES (${I18N_IDS.cEs}, ${COUNTRY_C_ID}, ${FALLBACK_LANG_ID}, ${NAMES.cEs}, ${`e2e-country-i18n-sort-c-es-${SUFFIX}`}, NOW())
    `);
    await db.execute(sql`
      INSERT INTO common_country_i18n (id, country_id, lang_id, name, slug, created_at)
      VALUES (${I18N_IDS.cEn}, ${COUNTRY_C_ID}, ${EN_LANG_ID}, ${NAMES.cEn}, ${`e2e-country-i18n-sort-c-en-${SUFFIX}`}, NOW())
    `);

    readerToken = (await jwtSigner.signAccess({ aci: READER_ID })).token;
  }, 60_000);

  afterAll(async () => {
    if (db) {
      for (const id of Object.values(I18N_IDS)) {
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

  const idsOf = (rows: unknown) => (rows as Array<{ id: string }>).map((row) => row.id);

  it('(a) es order: [{ field: "name", dir: "asc" }] → A, B, C', async () => {
    const res = await paginate(
      { where: { id: { in: SEEDED_IDS } }, order: [{ field: 'name', dir: 'asc' }] },
      'es',
    );

    expect(res.body.errors).toBeUndefined();
    expect(idsOf(res.body.data.commonPaginateCountries.rows)).toEqual(ES_ORDER);
  });

  it('(b) en order: [{ field: "name", dir: "asc" }] → C, B, A', async () => {
    const res = await paginate(
      { where: { id: { in: SEEDED_IDS } }, order: [{ field: 'name', dir: 'asc' }] },
      'en',
    );

    expect(res.body.errors).toBeUndefined();
    expect(idsOf(res.body.data.commonPaginateCountries.rows)).toEqual(EN_ORDER);
  });

  it('(c) en desc → A, B, C (reverse of the en asc order)', async () => {
    const res = await paginate(
      { where: { id: { in: SEEDED_IDS } }, order: [{ field: 'name', dir: 'desc' }] },
      'en',
    );

    expect(res.body.errors).toBeUndefined();
    expect(idsOf(res.body.data.commonPaginateCountries.rows)).toEqual([...EN_ORDER].reverse());
  });

  it('(d) each country once, count = 3, despite two companion rows per country', async () => {
    const res = await paginate(
      { where: { id: { in: SEEDED_IDS } }, order: [{ field: 'name', dir: 'asc' }] },
      'en',
    );

    expect(res.body.errors).toBeUndefined();
    const pagination = res.body.data.commonPaginateCountries;
    expect(pagination.count).toBe(3);
    expect(pagination.rows).toHaveLength(3);
  });

  it('(e) mixed order list [{ field: "name" }, { field: "rowId", dir: "desc" }] (buildSortOrder shape) → no error', async () => {
    const res = await paginate(
      {
        where: { id: { in: SEEDED_IDS } },
        order: [
          { field: 'name', dir: 'asc' },
          { field: 'rowId', dir: 'desc' },
        ],
      },
      'en',
    );

    expect(res.body.errors).toBeUndefined();
    expect(idsOf(res.body.data.commonPaginateCountries.rows)).toEqual(EN_ORDER);
  });

  it('(f) Content-Language: * → the specific D6 loud-rejection error, not just any error', async () => {
    const res = await paginate(
      { where: { id: { in: SEEDED_IDS } }, order: [{ field: 'name', dir: 'asc' }] },
      '*',
    );

    expect(res.body.errors).toBeDefined();
    // Design D6: under `*`, `add()`/`rewriteI18nFieldReferences` write the companion relation node
    // as `true` (no scoping `where` — there is no single displayed translation to sort by), and
    // `DrizzleCriteria`'s scoped-to-many-order classification (design D5,
    // `packages/core-back/.../drizzle.criteria.ts`'s `classifyOrderClause`) rejects that shape by
    // name. This pins the SPECIFIC rejection reason, not a coincidental one: the M2(f) measurement
    // recorded a DIFFERENT accidental cause (the column not existing, `42703`) that produced the
    // same generic "an error naming the field" shape for the wrong reason.
    const message = res.body.errors[0].message as string;
    expect(message).toMatch(/countryI18n\.name/);
    expect(message).toMatch(/no scoping "where"/i);
  });
});
