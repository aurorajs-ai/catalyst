/**
 * E2E — `tools/mailbox` catalog and its link from `business-partner-portal/legal-entity`
 * (change `add-tools-mailbox-catalog`).
 *
 * Boots the real app against the database and drives the real REST/GraphQL transports. No scenario
 * connects to a mail provider: the mailboxes carry no direction at all (name + address only).
 *
 * Scenarios (delta specs `tools-mailbox-catalog` and `business-partner-portal-mailbox-ingestion`):
 * - "The same address twice"
 * - "A linked mailbox cannot be deleted"
 * - "A mailbox already linked to another legal entity cannot be linked again"
 * - "The old mailbox fields are gone"
 * - "A legal entity cannot reference a mailbox that does not exist"
 */

import { BOOTSTRAP_OAUTH_CLIENT_ID } from '@api/o-auth/o-auth-bootstrap.seeder.js';
import { JWT_SIGNER, type IJwtSigner } from '@aurora/modules/authentication/domain/ports/index.js';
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

const PERMISSIONS = [
  'tools.mailbox.create',
  'tools.mailbox.delete',
  'businessPartnerPortal.legalEntity.create',
  'businessPartnerPortal.legalEntity.update',
];

describe('tools/mailbox catalog (e2e)', () => {
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let jwtSigner: IJwtSigner;
  let tmpKeysDir: string;
  let token: string;

  const SUFFIX = randomUUID().slice(0, 8);
  const ACCOUNT_ID = randomUUID();
  const COUNTRY_ID = randomUUID();

  // Every row this suite creates, so `afterAll` deletes only its own data.
  const mailboxIds: string[] = [];
  const legalEntityIds: string[] = [];

  const authed = (req: request.Test) => req.set('Authorization', `Bearer ${token}`);

  const createMailbox = async (label: string, address = `e2e-${label}-${SUFFIX}@test.local`) => {
    const id = randomUUID();
    mailboxIds.push(id);
    const res = await authed(request(app.getHttpServer()).post('/tools/mailbox/create')).send({
      id,
      name: `E2E ${label} ${SUFFIX}`,
      address,
    });
    return { id, address, res };
  };

  const legalEntityBody = (label: string, mailboxId?: string) => {
    const id = randomUUID();
    legalEntityIds.push(id);
    return {
      id,
      code: `E2E-${label}-${SUFFIX}`,
      name: `E2E legal entity ${label}`,
      tin: `TIN-${label}-${SUFFIX}`,
      countryId: COUNTRY_ID,
      sendWithUnmatchedTaxes: false,
      sendWithAmbiguousTaxes: false,
      rowAmountTolerance: 0,
      totalAmountTolerance: 0,
      isActive: true,
      ...(mailboxId ? { mailboxId } : {}),
    };
  };

  const createLegalEntity = (body: ReturnType<typeof legalEntityBody>) =>
    authed(request(app.getHttpServer()).post('/business-partner-portal/legal-entity/create')).send(
      body,
    );

  const countRows = async (
    table: 'tools_mailbox' | 'business_partner_portal_legal_entity',
    id: string,
  ) => {
    const result = await db.execute<{ n: number }>(
      sql`SELECT COUNT(*)::int AS n FROM ${sql.identifier(table)} WHERE id = ${id}`,
    );
    return result.rows[0].n;
  };

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-mailbox-catalog-keys-'));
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

    const dPermissions = JSON.stringify({ all: PERMISSIONS });
    await db.execute(sql`
      INSERT INTO iam_account (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
      VALUES (
        ${ACCOUNT_ID}, 'USER', ${`e2e-mailbox-catalog-${ACCOUNT_ID}@test.local`}, ${`e2e-mailbox-catalog-${ACCOUNT_ID}`},
        true, ${BOOTSTRAP_OAUTH_CLIENT_ID}, ARRAY[]::varchar[], ${dPermissions}::jsonb,
        ARRAY[]::uuid[], NOW()
      )
    `);

    await db.execute(sql`
      INSERT INTO common_country (id, iso_3166_alpha_2, iso_3166_alpha_3, iso_3166_numeric, created_at)
      VALUES (${COUNTRY_ID}, ${`M${SUFFIX.slice(0, 1)}`}, ${`M${SUFFIX.slice(0, 2)}`}, '997', NOW())
    `);

    token = (await createAccessTokenFixture(db, jwtSigner, { accountId: ACCOUNT_ID })).token;
  }, 60_000);

  afterAll(async () => {
    if (db) {
      await deleteAccessTokenFixtures(db);
      // FK-safe order: legal entities reference mailboxes and the country.
      for (const id of legalEntityIds) {
        await db.execute(sql`DELETE FROM business_partner_portal_legal_entity WHERE id = ${id}`);
      }
      for (const id of mailboxIds) {
        await db.execute(sql`DELETE FROM tools_mailbox WHERE id = ${id}`);
      }
      await db.execute(sql`DELETE FROM common_country WHERE id = ${COUNTRY_ID}`);
      await db.execute(sql`DELETE FROM iam_account WHERE id = ${ACCOUNT_ID}`);
    }
    delete process.env.OAUTH_STRATEGY;
    delete process.env.OAUTH_PRIVATE_KEY_PATH;
    delete process.env.OAUTH_PUBLIC_KEY_PATH;
    rmSync(tmpKeysDir, { recursive: true, force: true });
    await app?.close();
  }, 30_000);

  it('The same address twice: the second create is rejected with 409 Errors.UniqueConstraint and the first mailbox is unchanged', async () => {
    const first = await createMailbox('dup-a');
    expect(first.res.status).toBe(201);

    // Same address, different id and name: only the unique index on `address` can reject it.
    const second = await createMailbox('dup-b', first.address);

    expect(second.res.status).toBe(409);
    expect(second.res.body.translation).toBe('Errors.UniqueConstraint');
    expect(second.res.body.params.field).toBe('address');
    expect(second.res.body.params.value).toBe(first.address);

    expect(await countRows('tools_mailbox', second.id)).toBe(0);
    const stored = await db.execute<{ id: string; name: string }>(
      sql`SELECT id, name FROM tools_mailbox WHERE address = ${first.address}`,
    );
    expect(stored.rows).toEqual([{ id: first.id, name: `E2E dup-a ${SUFFIX}` }]);
  });

  it('A linked mailbox cannot be deleted: 409 tools.error.mailboxInUse, mailbox and legal entity unchanged', async () => {
    const mailbox = await createMailbox('in-use');
    expect(mailbox.res.status).toBe(201);

    const legalEntity = legalEntityBody('in-use', mailbox.id);
    expect((await createLegalEntity(legalEntity)).status).toBe(201);

    const res = await authed(
      request(app.getHttpServer()).delete(`/tools/mailbox/delete/${mailbox.id}`),
    );

    expect(res.status).toBe(409);
    expect(res.body.translation).toBe('tools.error.mailboxInUse');

    expect(await countRows('tools_mailbox', mailbox.id)).toBe(1);
    const link = await db.execute<{ mailbox_id: string }>(
      sql`SELECT mailbox_id FROM business_partner_portal_legal_entity WHERE id = ${legalEntity.id}`,
    );
    expect(link.rows).toEqual([{ mailbox_id: mailbox.id }]);
  });

  it('A mailbox already linked to another legal entity cannot be linked again (create): 409 Errors.UniqueConstraint on mailbox_id', async () => {
    const mailbox = await createMailbox('shared-create');
    const legalEntityA = legalEntityBody('shared-create-a', mailbox.id);
    expect((await createLegalEntity(legalEntityA)).status).toBe(201);

    const legalEntityB = legalEntityBody('shared-create-b', mailbox.id);
    const res = await createLegalEntity(legalEntityB);

    expect(res.status).toBe(409);
    expect(res.body.translation).toBe('Errors.UniqueConstraint');
    expect(res.body.params.field).toBe('mailbox_id');
    expect(res.body.params.value).toBe(mailbox.id);
    expect(await countRows('business_partner_portal_legal_entity', legalEntityB.id)).toBe(0);
  });

  it('A mailbox already linked to another legal entity cannot be linked again (update): 409 and the legal entity keeps no mailbox', async () => {
    const mailbox = await createMailbox('shared-update');
    expect((await createLegalEntity(legalEntityBody('shared-update-a', mailbox.id))).status).toBe(
      201,
    );

    const legalEntityB = legalEntityBody('shared-update-b');
    expect((await createLegalEntity(legalEntityB)).status).toBe(201);

    const res = await authed(
      request(app.getHttpServer()).put('/business-partner-portal/legal-entity/update'),
    ).send({ id: legalEntityB.id, mailboxId: mailbox.id });

    expect(res.status).toBe(409);
    expect(res.body.translation).toBe('Errors.UniqueConstraint');
    expect(res.body.params.field).toBe('mailbox_id');

    const stored = await db.execute<{ mailbox_id: string | null }>(
      sql`SELECT mailbox_id FROM business_partner_portal_legal_entity WHERE id = ${legalEntityB.id}`,
    );
    expect(stored.rows).toEqual([{ mailbox_id: null }]);
  });

  // The FK error (23503) is not mapped to a handled response, same as any FK column: only "rejected,
  // nothing written" is asserted, never a specific status.
  it('A legal entity cannot reference a mailbox that does not exist (create): rejected and nothing is written', async () => {
    const body = legalEntityBody('missing-mailbox-create', randomUUID());

    const res = await createLegalEntity(body);

    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(await countRows('business_partner_portal_legal_entity', body.id)).toBe(0);
  });

  it('A legal entity cannot reference a mailbox that does not exist (update): rejected and mailbox_id unchanged', async () => {
    const legalEntity = legalEntityBody('missing-mailbox-update');
    expect((await createLegalEntity(legalEntity)).status).toBe(201);

    const res = await authed(
      request(app.getHttpServer()).put('/business-partner-portal/legal-entity/update'),
    ).send({ id: legalEntity.id, mailboxId: randomUUID() });

    expect(res.status).toBeGreaterThanOrEqual(400);
    const stored = await db.execute<{ mailbox_id: string | null }>(
      sql`SELECT mailbox_id FROM business_partner_portal_legal_entity WHERE id = ${legalEntity.id}`,
    );
    expect(stored.rows).toEqual([{ mailbox_id: null }]);
  });

  describe('The old mailbox fields are gone: GraphQL rejects them in the legal-entity inputs', () => {
    const REMOVED_FIELDS = [
      'mailboxCredentials',
      'isConfigurationComplete',
      'mailboxAddress',
      'mailboxProvider',
    ];

    const graphql = (query: string) =>
      authed(request(app.getHttpServer()).post('/graphql'))
        .set('Content-Type', 'application/json')
        .send({ query });

    it.each(REMOVED_FIELDS)('create input rejects %s', async (field) => {
      const body = legalEntityBody(`gql-create-${field}`);
      const res = await graphql(`mutation {
        businessPartnerPortalCreateLegalEntity(payload: {
          id: "${body.id}", code: "${body.code}", name: "${body.name}", tin: "${body.tin}",
          countryId: "${COUNTRY_ID}", sendWithUnmatchedTaxes: false, sendWithAmbiguousTaxes: false,
          rowAmountTolerance: 0,
          totalAmountTolerance: 0, isActive: true, ${field}: "x"
        }) { id }
      }`);

      expect(res.body.errors?.[0]?.extensions?.code).toBe('GRAPHQL_VALIDATION_FAILED');
      expect(res.body.errors[0].message).toContain(field);
      expect(res.body.data).toBeUndefined();
      expect(await countRows('business_partner_portal_legal_entity', body.id)).toBe(0);
    });

    it.each(REMOVED_FIELDS)('update input rejects %s', async (field) => {
      const res = await graphql(`mutation {
        businessPartnerPortalUpdateLegalEntityById(payload: { id: "${randomUUID()}", ${field}: "x" }) { id }
      }`);

      expect(res.body.errors?.[0]?.extensions?.code).toBe('GRAPHQL_VALIDATION_FAILED');
      expect(res.body.errors[0].message).toContain(field);
      expect(res.body.data).toBeUndefined();
    });
  });
});
