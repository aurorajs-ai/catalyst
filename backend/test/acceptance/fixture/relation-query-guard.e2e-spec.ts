/**
 * E2E acceptance test — a relation the `FieldSchema` does not declare must not be a way around
 * the `@Format` masking (`reject-relations-undeclared-in-field-schema`, task 1.1, TDD red).
 *
 * `FixtureCustomFieldParent` declares `customFieldValues` and the value aggregate declares NO
 * `customFieldParent` back-reference, yet Drizzle's relation graph does have it. A client that
 * walks `customFieldValues -> customFieldParent -> customFieldValues` through `query.relations`
 * reaches the value rows by a path the `@Format` pipeline never visits, so the `ENCRYPTED`
 * `valueEncrypted` ciphertext comes back unmasked.
 *
 * Proven against a REAL, fully-booted `AppModule` and the real REST route
 * `POST /fixture/custom-field-parents/paginate`. The repository now rejects any relation the
 * FieldSchema does not declare with a 400 `Errors.RelationNotQueryable`; the declared relations
 * (`customFieldValues`, the server-added i18n companion) must keep working.
 *
 * Seeding goes through the REAL write path (the tools GraphQL mutations and the parent create
 * mutation), as `custom-field-capability.e2e-spec.ts` does: the parent needs its i18n companion
 * row, which only the real write path produces. The definition is `required: false` and is the
 * only one this suite owns.
 *
 * FIXTURE ISOLATION. The suites run in parallel workers against one dev database, so every row
 * here is keyed to ids generated per run and deleted in `afterAll`.
 */

import { JWT_SIGNER, type IJwtSigner } from '@aurora/modules/authentication/domain/ports/index.js';
import { Crypt, DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { sql, type SQL } from 'drizzle-orm';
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

const PARENT_GET = 'fixture.customFieldParent.get';
const PARENT_CREATE = 'fixture.customFieldParent.create';
const TOOLS_GROUP_CREATE = 'tools.customFieldGroup.create';
const TOOLS_DEFINITION_CREATE = 'tools.customFieldDefinition.create';

const RUN_KEY = randomUUID().slice(0, 8);
const ACCOUNT_ID = randomUUID();
const GROUP_ID = randomUUID();
const ENC_DEF_ID = randomUUID();
const PARENT_ID = randomUUID();
const PLAINTEXT = `s3cr3t-relation-guard-${RUN_KEY}`;

/** Every `valueEncrypted` anywhere in a JSON body that carries a value (not null/undefined). */
function collectEncryptedValues(node: unknown, found: unknown[] = []): unknown[] {
  if (Array.isArray(node)) {
    for (const item of node) collectEncryptedValues(item, found);
  } else if (node !== null && typeof node === 'object') {
    for (const [key, value] of Object.entries(node)) {
      if (key === 'valueEncrypted' && value !== null && value !== undefined) found.push(value);
      collectEncryptedValues(value, found);
    }
  }
  return found;
}

describe('fixture — undeclared relation cannot bypass the valueEncrypted masking (e2e)', () => {
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let jwtSigner: IJwtSigner;
  let tmpKeysDir: string;
  let token: string;
  let persistedCiphertext: string;

  const graphql = (query: string, variables: Record<string, unknown>) =>
    request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json')
      // The parent uses i18nStrategy: table, so its create needs a content language.
      .set('Content-Language', 'en')
      .send({ query, variables });

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-relation-guard-keys-'));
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
      all: [PARENT_GET, PARENT_CREATE, TOOLS_GROUP_CREATE, TOOLS_DEFINITION_CREATE],
    });
    await db.execute(sql`
      INSERT INTO iam_account
        (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
      VALUES (
        ${ACCOUNT_ID}, 'USER', ${`e2e-relation-guard-${RUN_KEY}@test.local`}, ${`e2e-relation-guard-${RUN_KEY}`},
        true, ${randomUUID()}, ARRAY[]::varchar[], ${dPermissions}::jsonb,
        ARRAY[]::uuid[], NOW()
      )
    `);

    token = (await createAccessTokenFixture(db, jwtSigner, { accountId: ACCOUNT_ID })).token;

    const group = await graphql(
      `
        mutation ($payload: ToolsCreateCustomFieldGroupInput!) {
          toolsCreateCustomFieldGroup(payload: $payload) {
            id
          }
        }
      `,
      {
        payload: {
          id: GROUP_ID,
          code: `e2eRelGuardGroup${RUN_KEY}`,
          labelI18n: { en: 'E2E Relation Guard Group' },
          entityTypes: ['FixtureCustomFieldParent'],
          isTab: false,
        },
      },
    );
    expect(group.body.errors).toBeUndefined();

    const definition = await graphql(
      `
        mutation ($payload: ToolsCreateCustomFieldDefinitionInput!) {
          toolsCreateCustomFieldDefinition(payload: $payload) {
            id
          }
        }
      `,
      {
        payload: {
          id: ENC_DEF_ID,
          key: `e2eRelGuardEnc${RUN_KEY}`,
          groupId: GROUP_ID,
          type: 'ENCRYPTED',
          required: false,
          labelI18n: { en: 'enc' },
          searchable: false,
          filterable: false,
        },
      },
    );
    expect(definition.body.errors).toBeUndefined();

    const parent = await graphql(
      `
        mutation ($payload: FixtureCreateCustomFieldParentInput!) {
          fixtureCreateCustomFieldParent(payload: $payload) {
            id
          }
        }
      `,
      {
        payload: {
          id: PARENT_ID,
          code: `relGuardParent${RUN_KEY}`,
          name: 'Relation guard parent',
          customFieldValues: [{ definitionId: ENC_DEF_ID, value: PLAINTEXT }],
        },
      },
    );
    expect(parent.body.errors).toBeUndefined();

    // The seed must really be persisted as ciphertext, or "no ciphertext in the response" would
    // hold vacuously.
    const { rows } = await db.execute<{ value_encrypted: string | null }>(sql`
      SELECT value_encrypted FROM fixture_custom_field_parent_custom_field_value
      WHERE custom_field_parent_id = ${PARENT_ID} AND definition_id = ${ENC_DEF_ID}
    `);
    expect(rows).toHaveLength(1);
    persistedCiphertext = rows[0].value_encrypted as string;
    expect(persistedCiphertext).toBeTruthy();
    expect(persistedCiphertext).not.toBe(PLAINTEXT);
    expect(Crypt.decryptWithAuroraPrivateKey(persistedCiphertext)).toBe(PLAINTEXT);
  }, 60_000);

  afterAll(async () => {
    if (db) await deleteAccessTokenFixtures(db);
    const failures: string[] = [];
    if (db) {
      const statements: SQL[] = [
        sql`DELETE FROM fixture_custom_field_parent_custom_field_value WHERE custom_field_parent_id = ${PARENT_ID}`,
        sql`DELETE FROM fixture_custom_field_parent_i18n WHERE custom_field_parent_id = ${PARENT_ID}`,
        sql`DELETE FROM fixture_custom_field_parent WHERE id = ${PARENT_ID}`,
        sql`DELETE FROM tools_custom_field_definition WHERE id = ${ENC_DEF_ID}`,
        sql`DELETE FROM tools_custom_field_group WHERE id = ${GROUP_ID}`,
        sql`DELETE FROM iam_account WHERE id = ${ACCOUNT_ID}`,
      ];
      for (const statement of statements) {
        try {
          await db.execute(statement);
        } catch (error) {
          failures.push(error instanceof Error ? error.message : String(error));
        }
      }
    }

    delete process.env.OAUTH_STRATEGY;
    delete process.env.OAUTH_PRIVATE_KEY_PATH;
    delete process.env.OAUTH_PUBLIC_KEY_PATH;
    rmSync(tmpKeysDir, { recursive: true, force: true });
    await app?.close();

    if (failures.length > 0) {
      throw new Error(`e2e cleanup left rows behind:\n- ${failures.join('\n- ')}`);
    }
  }, 30_000);

  const paginate = (body: Record<string, unknown>) =>
    request(app.getHttpServer())
      .post('/fixture/custom-field-parents/paginate')
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json')
      .set('Content-Language', 'en')
      .send(body);

  /**
   * Status AND translation key: a 400 from validation, tenancy or anything else must not pass.
   * `params.relation` names the first undeclared hop as the client sent it, and the body never
   * carries the stored ciphertext.
   */
  function expectRelationRejected(res: request.Response, relation: string): void {
    expect(res.status).toBe(400);
    expect(res.body.translation).toBe('Errors.RelationNotQueryable');
    expect(res.body.params).toEqual({ relation, aggregate: expect.any(String) });
    expect(collectEncryptedValues(res.body)).toEqual([]);
    expect(JSON.stringify(res.body)).not.toContain(persistedCiphertext);
  }

  // `customFieldValues` is declared; the value's back-relation to its parent is not.
  const UNDECLARED_BACK_RELATION = 'customFieldValues.customFieldParent';
  const BACK_RELATION_WALK = {
    customFieldValues: {
      relations: { customFieldParent: { relations: { customFieldValues: true } } },
    },
  };

  describe('an undeclared relation is rejected with 400 Errors.RelationNotQueryable', () => {
    it('relations walk customFieldValues -> customFieldParent -> customFieldValues', async () => {
      const res = await paginate({
        query: { where: { id: { eq: PARENT_ID } }, relations: BACK_RELATION_WALK },
      });

      expectRelationRejected(res, UNDECLARED_BACK_RELATION);
    });

    it('the same relations walk sent only in the constraint', async () => {
      const res = await paginate({
        constraint: { where: { id: { eq: PARENT_ID } }, relations: BACK_RELATION_WALK },
      });

      expectRelationRejected(res, UNDECLARED_BACK_RELATION);
    });

    it('a where filter through the back-relation (valueEncrypted oracle shape)', async () => {
      const res = await paginate({
        query: {
          where: {
            customFieldValues: {
              customFieldParent: { customFieldValues: { valueEncrypted: { isNull: false } } },
            },
          },
        },
      });

      expectRelationRejected(res, UNDECLARED_BACK_RELATION);
    });

    it('an order dot-path through the back-relation', async () => {
      const res = await paginate({
        query: {
          where: { id: { eq: PARENT_ID } },
          order: [{ field: 'customFieldValues.customFieldParent.code', dir: 'asc' }],
        },
      });

      expectRelationRejected(res, UNDECLARED_BACK_RELATION);
    });
  });

  it('GraphQL: the rejection carries statusCode 400 and the translation key in extensions.originalError', async () => {
    const res = await graphql(
      `
        query ($query: QueryStatementInput) {
          fixturePaginateCustomFieldParents(query: $query) {
            total
            count
            rows
          }
        }
      `,
      { query: { where: { id: { eq: PARENT_ID } }, relations: BACK_RELATION_WALK } },
    );

    const originalError = res.body.errors?.[0]?.extensions?.originalError;
    expect(originalError).toBeDefined();
    expect(originalError.statusCode).toBe(400);
    expect(originalError.translation).toBe('Errors.RelationNotQueryable');
    expect(originalError.params).toEqual({
      relation: UNDECLARED_BACK_RELATION,
      aggregate: expect.any(String),
    });
    expect(collectEncryptedValues(res.body)).toEqual([]);
    expect(JSON.stringify(res.body)).not.toContain(persistedCiphertext);
  });

  describe('declared relations keep working', () => {
    it('relations: { customFieldValues: true } returns the value row with valueEncrypted masked', async () => {
      const res = await paginate({
        query: { where: { id: { eq: PARENT_ID } }, relations: { customFieldValues: true } },
      });

      expect(res.status).toBe(200);
      const values = (res.body.rows?.[0]?.customFieldValues ?? []) as {
        definitionId: string;
        valueEncrypted?: string | null;
      }[];
      const encryptedRow = values.find((value) => value.definitionId === ENC_DEF_ID);
      expect(encryptedRow).toBeDefined();
      // The `encrypted` type handler formats to undefined (BR-TOOLS-CUSTOM-FIELD-007): the key is
      // absent or null, never the ciphertext.
      expect(encryptedRow!.valueEncrypted ?? null).toBeNull();
      expect(collectEncryptedValues(res.body)).toEqual([]);
    });

    it('a paginate with Content-Language still adds the server-side i18n companion and returns the parent', async () => {
      // The read handler adds `customFieldParentI18n` to the constraint itself; it must be a
      // declared relation or this read would be rejected like the client-sent ones above.
      const res = await paginate({ query: { where: { id: { eq: PARENT_ID } } } });

      expect(res.status).toBe(200);
      expect(res.body.rows).toHaveLength(1);
      expect(res.body.rows[0].id).toBe(PARENT_ID);
    });
  });
});
