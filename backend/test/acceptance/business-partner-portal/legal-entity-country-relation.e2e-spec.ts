/**
 * E2E — country relation on `business-partner-portal/legal-entity`.
 *
 * `legalEntity.country` is a CROSS-BC relation (`business-partner-portal` → `common`), declared
 * only in the merged cross-BC relations config
 * (`backend/src/@config/drizzle/aurora-drizzle-schema.ts`'s `crossBcRelations`), not in
 * `business-partner-portal.relations.ts` itself. This test measures TWO things:
 *
 * 1. The cross-BC NESTED load: can a `business-partner-portal` query reach `country.countryI18n`
 *    at all? `commonCountry`'s OWN relations (`countryI18n`) live in `common.relations.ts` and are
 *    merged into ONE flat `auroraDrizzleRelations` object — RQB v2 resolves a table's relation set
 *    once, table-scoped, regardless of which BC's query started the traversal. If this were
 *    rejected ("unknown relation"), it would invalidate D2's premise and this change would stop
 *    here.
 * 2. The full read-through-relation contract: `country.name` translated in the request language,
 *    AND `mailboxCredentials` (BR-BPP-LEGAL-ENTITY-002, `type: 'encrypted'`) still masked to
 *    `undefined` on the SAME row — the flatten must run in front of the host's own masking, not
 *    around it.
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

const FALLBACK_LANG_ID = coreLangs.find((lang) => lang.iso6392 === 'es')!.id;
const EN_LANG_ID = coreLangs.find((lang) => lang.iso6392 === 'en')!.id;

describe('business-partner-portal/legal-entity — country relation (e2e, cross-BC)', () => {
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let jwtSigner: IJwtSigner;
  let tmpKeysDir: string;

  const READER_ID = randomUUID();
  const COUNTRY_ID = randomUUID();
  const COUNTRY_I18N_ES_ID = randomUUID();
  const COUNTRY_I18N_EN_ID = randomUUID();
  const LEGAL_ENTITY_ID = randomUUID();
  const SUFFIX = randomUUID().slice(0, 8);
  const COUNTRY_NAME_EN = `E2E Country ${SUFFIX}`;
  const MAILBOX_CREDENTIALS_CIPHERTEXT = `e2e-ciphertext-${SUFFIX}`;

  let readerToken: string;

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-legal-entity-country-relation-keys-'));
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
        ${READER_ID}, 'USER', ${`e2e-legal-entity-${READER_ID}@test.local`}, ${`e2e-legal-entity-${READER_ID}`},
        true, ${BOOTSTRAP_OAUTH_CLIENT_ID}, ARRAY[]::varchar[], ${dPermissions}::jsonb,
        ARRAY[]::uuid[], NOW()
      )
    `);

    await db.execute(sql`
      INSERT INTO common_country (id, iso_3166_alpha_2, iso_3166_alpha_3, iso_3166_numeric, created_at)
      VALUES (${COUNTRY_ID}, ${`Y${SUFFIX.slice(0, 1)}`}, ${`Y${SUFFIX.slice(0, 2)}`}, '998', NOW())
    `);
    await db.execute(sql`
      INSERT INTO common_country_i18n (id, country_id, lang_id, name, slug, created_at)
      VALUES (${COUNTRY_I18N_ES_ID}, ${COUNTRY_ID}, ${FALLBACK_LANG_ID}, ${`E2E Pais ${SUFFIX}`}, ${`e2e-legal-country-es-${SUFFIX}`}, NOW())
    `);
    await db.execute(sql`
      INSERT INTO common_country_i18n (id, country_id, lang_id, name, slug, created_at)
      VALUES (${COUNTRY_I18N_EN_ID}, ${COUNTRY_ID}, ${EN_LANG_ID}, ${COUNTRY_NAME_EN}, ${`e2e-legal-country-en-${SUFFIX}`}, NOW())
    `);

    // `mailboxCredentials` persisted (any ciphertext-shaped string — decryption is out of scope
    // here): BR-BPP-LEGAL-ENTITY-002 says it must never come back on a read, relation flatten or not.
    await db.execute(sql`
      INSERT INTO business_partner_portal_legal_entity
        (id, code, name, tin, country_id, mailbox_credentials, is_active, created_at)
      VALUES (
        ${LEGAL_ENTITY_ID}, ${`E2E-${SUFFIX}`}, 'E2E Legal Entity', ${`TIN-${SUFFIX}`},
        ${COUNTRY_ID}, ${MAILBOX_CREDENTIALS_CIPHERTEXT}, true, NOW()
      )
    `);

    readerToken = (await createAccessTokenFixture(db, jwtSigner, { accountId: READER_ID })).token;
  }, 60_000);

  afterAll(async () => {
    if (db) {
      await deleteAccessTokenFixtures(db);
      await db.execute(
        sql`DELETE FROM business_partner_portal_legal_entity WHERE id = ${LEGAL_ENTITY_ID}`,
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

  it('M2 probe: the cross-BC nested relation path (country.countryI18n) is accepted, not rejected as unknown', async () => {
    const QUERY = `query ($query: QueryStatementInput) {
      businessPartnerPortalPaginateLegalEntities(query: $query) {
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
          query: {
            where: { id: { eq: LEGAL_ENTITY_ID } },
            relations: { country: { relations: { countryI18n: true } } },
          },
        },
      })
      .expect(200);

    // The measurement is "no GraphQL/Drizzle error naming `countryI18n` as unknown" — the exact
    // response shape (translated or not) is asserted by the next test, through the generated
    // read path once it exists.
    expect(res.body.errors).toBeUndefined();
  });

  it('businessPartnerPortalPaginateLegalEntities: requested country relation resolves the translated name AND keeps mailboxCredentials masked', async () => {
    const QUERY = `query ($query: QueryStatementInput) {
      businessPartnerPortalPaginateLegalEntities(query: $query) {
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
          query: { where: { id: { eq: LEGAL_ENTITY_ID } }, relations: { country: true } },
        },
      })
      .expect(200);

    expect(res.body.errors).toBeUndefined();

    const rows = res.body.data.businessPartnerPortalPaginateLegalEntities.rows as Array<
      Record<string, unknown>
    >;
    expect(rows).toHaveLength(1);
    const [row] = rows;

    expect(row.mailboxCredentials == null).toBe(true);

    const country = row.country as { id: string; name: unknown };
    expect(country.id).toBe(COUNTRY_ID);
    expect(country.name).toBe(COUNTRY_NAME_EN);
  });
});
