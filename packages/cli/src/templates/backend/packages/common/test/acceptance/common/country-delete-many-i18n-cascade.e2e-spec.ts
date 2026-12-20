/**
 * E2E — delete-many on `common/country` (table-i18n companion) cascades to the translations of the
 * rows it deleted, and ONLY those (T-513).
 *
 * The service collects the ids of the cascade from a read. A client `aggregation` in the constraint
 * replaces that read's SELECT list, so `max(externalId) AS id` would make the cascade delete the
 * translations of ANY country whose id sits in a column the caller controls.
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

const COUNTRY_DELETE_PERMISSION = 'common.country.delete';

const FALLBACK_LANG_ID = coreLangs.find((lang) => lang.iso6392 === 'es')!.id;
const EN_LANG_ID = coreLangs.find((lang) => lang.iso6392 === 'en')!.id;

describe('common/country — delete-many i18n cascade (e2e)', () => {
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let jwtSigner: IJwtSigner;
  let tmpKeysDir: string;
  let token: string;

  const DELETER_ID = randomUUID();
  const SUFFIX = randomUUID().slice(0, 8);

  // The attacker's own country carries the VICTIM's id in `external_id` (varchar(64)).
  const VICTIM_ID = randomUUID();
  const TARGET_ID = randomUUID();
  const CONTROL_ID = randomUUID();
  const I18N_IDS = {
    victimEs: randomUUID(),
    victimEn: randomUUID(),
    targetEs: randomUUID(),
    controlEs: randomUUID(),
  };

  const COUNTRY_IDS = [VICTIM_ID, TARGET_ID, CONTROL_ID];

  const insertCountry = (id: string, alpha2: string, alpha3: string, externalId: string | null) =>
    db.execute(sql`
      INSERT INTO common_country (id, iso_3166_alpha_2, iso_3166_alpha_3, iso_3166_numeric, external_id, created_at)
      VALUES (${id}, ${alpha2}, ${alpha3}, '974', ${externalId}, NOW())
    `);
  const insertI18n = (id: string, countryId: string, langId: string, name: string) =>
    db.execute(sql`
      INSERT INTO common_country_i18n (id, country_id, lang_id, name, slug, created_at)
      VALUES (${id}, ${countryId}, ${langId}, ${name}, ${`e2e-del-i18n-${id}`}, NOW())
    `);
  const i18nExists = async (id: string) =>
    ((await db.execute(sql`SELECT id FROM common_country_i18n WHERE id = ${id}`)) as any).rows
      .length === 1;

  const countryExists = async (id: string) =>
    ((await db.execute(sql`SELECT id FROM common_country WHERE id = ${id}`)) as any).rows.length ===
    1;

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-country-delete-many-keys-'));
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

    const dPermissions = JSON.stringify({ all: [COUNTRY_DELETE_PERMISSION] });
    await db.execute(sql`
      INSERT INTO iam_account (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
      VALUES (
        ${DELETER_ID}, 'USER', ${`e2e-country-delete-many-${DELETER_ID}@test.local`}, ${`e2e-country-delete-many-${DELETER_ID}`},
        true, ${BOOTSTRAP_OAUTH_CLIENT_ID}, ARRAY[]::varchar[], ${dPermissions}::jsonb,
        ARRAY[]::uuid[], NOW()
      )
    `);

    await insertCountry(VICTIM_ID, `V${SUFFIX.slice(0, 1)}`, `V${SUFFIX.slice(0, 2)}`, null);
    await insertCountry(TARGET_ID, `T${SUFFIX.slice(0, 1)}`, `T${SUFFIX.slice(0, 2)}`, VICTIM_ID);
    await insertCountry(CONTROL_ID, `C${SUFFIX.slice(0, 1)}`, `C${SUFFIX.slice(0, 2)}`, null);
    await insertI18n(I18N_IDS.victimEs, VICTIM_ID, FALLBACK_LANG_ID, `E2E Victim ${SUFFIX}`);
    await insertI18n(I18N_IDS.victimEn, VICTIM_ID, EN_LANG_ID, `E2E VictimEn ${SUFFIX}`);
    await insertI18n(I18N_IDS.targetEs, TARGET_ID, FALLBACK_LANG_ID, `E2E Target ${SUFFIX}`);
    await insertI18n(I18N_IDS.controlEs, CONTROL_ID, FALLBACK_LANG_ID, `E2E Control ${SUFFIX}`);

    token = (await createAccessTokenFixture(db, jwtSigner, { accountId: DELETER_ID })).token;
  }, 60_000);

  afterAll(async () => {
    if (db) {
      await deleteAccessTokenFixtures(db);
      for (const id of Object.values(I18N_IDS)) {
        await db.execute(sql`DELETE FROM common_country_i18n WHERE id = ${id}`);
      }
      for (const id of COUNTRY_IDS) {
        await db.execute(sql`DELETE FROM common_country WHERE id = ${id}`);
      }
      await db.execute(sql`DELETE FROM iam_account WHERE id = ${DELETER_ID}`);
    }
    delete process.env.OAUTH_STRATEGY;
    delete process.env.OAUTH_PRIVATE_KEY_PATH;
    delete process.env.OAUTH_PUBLIC_KEY_PATH;
    rmSync(tmpKeysDir, { recursive: true, force: true });
    await app?.close();
  }, 30_000);

  const DELETE = `mutation ($query: QueryStatementInput, $constraint: QueryStatementInput) {
    commonDeleteCountries(query: $query, constraint: $constraint) { id }
  }`;

  const deleteMany = (variables: unknown) =>
    request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json')
      .send({ query: DELETE, variables });

  it('control: a plain delete-many removes the translations of the countries it deleted', async () => {
    const res = await deleteMany({ query: { where: { id: { eq: CONTROL_ID } } } });

    expect(res.body.errors).toBeUndefined();
    expect(await i18nExists(I18N_IDS.controlEs)).toBe(false);
  });

  it('an id-aliased aggregation in the constraint does not delete the translations of another country', async () => {
    const res = await deleteMany({
      query: { where: { id: { eq: TARGET_ID } } },
      constraint: { aggregation: { fields: [{ fn: 'max', field: 'externalId', as: 'id' }] } },
    });

    expect(res.body.errors).toBeUndefined();
    expect(await countryExists(TARGET_ID)).toBe(false);
    expect(await i18nExists(I18N_IDS.victimEs)).toBe(true);
    expect(await i18nExists(I18N_IDS.victimEn)).toBe(true);
  });
});
