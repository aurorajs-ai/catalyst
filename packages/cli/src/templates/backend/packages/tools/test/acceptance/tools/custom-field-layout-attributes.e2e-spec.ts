/**
 * e2e — the layout attributes of `tools/custom-field-group` and `tools/custom-field-definition`:
 * `isTab`, `headerClasses`, an `icon` holding an image URL, and a definition's `sort`/`classes`.
 *
 * `isTab` is `nullable: false` with `defaultValue: false` in the YAML — like the sibling
 * required/searchable/filterable booleans already on custom-field-definition, the generator
 * emits it as a required (non-null) GraphQL create-input field with no GraphQL-level default, so
 * every create in this suite sends it explicitly; `defaultValue: false` seeds the admin FORM's
 * local model, not an API-level omission.
 *
 * Boots the real `AppModule` (real DB, real Drizzle) and drives it over GraphQL with `supertest`,
 * mirroring `fixture/custom-field-capability.e2e-spec.ts`'s account/token setup — these ARE the
 * `tools` aggregates under test, so there is no lighter fixture BC to borrow the way that suite
 * borrows `fixture`.
 *
 * Every row this suite creates is deleted in `afterAll`, keyed to this run's own `randomUUID()`.
 */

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

const RUN_KEY = randomUUID().slice(0, 8);
const ACCOUNT_ID = randomUUID();

const GROUP_DEFAULT_ID = randomUUID(); // created with isTab: false
const GROUP_ICON_ID = randomUUID(); // saved with a 300-char https:// icon
const GROUP_HEADER_CLASSES_ID = randomUUID(); // saved with headerClasses
const DEFINITION_GROUP_ID = randomUUID(); // hosts the sort/classes definition
const DEFINITION_ID = randomUUID(); // saved with sort: 2 and classes

const LONG_ICON_URL = `https://example.com/icons/${'a'.repeat(300 - 'https://example.com/icons/'.length)}`;

describe('tools custom-fields — layout attributes (e2e)', () => {
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let jwtSigner: IJwtSigner;
  let tmpKeysDir: string;
  let token: string;

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-custom-field-layout-keys-'));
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
      all: [
        'tools.customFieldGroup.create',
        'tools.customFieldGroup.get',
        'tools.customFieldDefinition.create',
        'tools.customFieldDefinition.get',
      ],
    });
    await db.execute(sql`
      INSERT INTO iam_account
        (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
      VALUES (
        ${ACCOUNT_ID}, 'USER', ${`e2e-custom-field-layout-${RUN_KEY}@test.local`}, ${`e2e-custom-field-layout-${RUN_KEY}`},
        true, ${randomUUID()}, ARRAY[]::varchar[], ${dPermissions}::jsonb,
        ARRAY[]::uuid[], NOW()
      )
    `);

    token = (await createAccessTokenFixture(db, jwtSigner, { accountId: ACCOUNT_ID })).token;
  }, 60_000);

  afterAll(async () => {
    if (db) await deleteAccessTokenFixtures(db);
    const failures: string[] = [];
    if (db) {
      const statements = [
        sql`DELETE FROM tools_custom_field_definition WHERE id = ${DEFINITION_ID}`,
        sql`DELETE FROM tools_custom_field_group WHERE id IN (${GROUP_DEFAULT_ID}, ${GROUP_ICON_ID}, ${GROUP_HEADER_CLASSES_ID}, ${DEFINITION_GROUP_ID})`,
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

  function toolsRequest(query: string, variables?: Record<string, unknown>) {
    return request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json')
      .send({ query, variables });
  }

  function expectNoGraphqlErrors(body: { errors?: unknown[] }): void {
    expect(body.errors).toBeUndefined();
  }

  function createGroup(payload: Record<string, unknown>) {
    return toolsRequest(
      `mutation ($payload: ToolsCreateCustomFieldGroupInput!) {
        toolsCreateCustomFieldGroup(payload: $payload) {
          id isTab headerClasses icon
        }
      }`,
      { payload },
    );
  }

  function findGroupById(id: string) {
    return toolsRequest(
      `query ($id: ID) {
        toolsFindCustomFieldGroupById(id: $id) {
          id isTab headerClasses icon
        }
      }`,
      { id },
    );
  }

  function createDefinition(payload: Record<string, unknown>) {
    return toolsRequest(
      `mutation ($payload: ToolsCreateCustomFieldDefinitionInput!) {
        toolsCreateCustomFieldDefinition(payload: $payload) {
          id sort classes
        }
      }`,
      { payload },
    );
  }

  function findDefinitionById(id: string) {
    return toolsRequest(
      `query ($id: ID) {
        toolsFindCustomFieldDefinitionById(id: $id) {
          id sort classes
        }
      }`,
      { id },
    );
  }

  // isTab is nullable: false with defaultValue: false in the YAML — like the sibling
  // required/searchable/filterable booleans on custom-field-definition, the generator emits it
  // as a required (non-null) GraphQL create input field with no GraphQL-level default, so the
  // API contract always expects a value. `defaultValue: false` seeds the admin FORM's local
  // model (`init?.isTab ?? false`), not an omission at the wire level — this case exercises a
  // group explicitly saved as isTab: false (not toggled to a tab), the "not a tab" scenario.
  it('a group saved with isTab: false reads back isTab: false', async () => {
    const createRes = await createGroup({
      id: GROUP_DEFAULT_ID,
      code: `e2eLayoutDefault${RUN_KEY}`,
      labelI18n: { en: 'Layout default group' },
      isTab: false,
    });
    expectNoGraphqlErrors(createRes.body);
    expect(createRes.body.data.toolsCreateCustomFieldGroup.isTab).toBe(false);

    const findRes = await findGroupById(GROUP_DEFAULT_ID);
    expectNoGraphqlErrors(findRes.body);
    expect(findRes.body.data.toolsFindCustomFieldGroupById.isTab).toBe(false);
  });

  it('a group saved with a 300-character https:// image URL as icon reads it back unchanged', async () => {
    expect(LONG_ICON_URL.length).toBe(300);

    const createRes = await createGroup({
      id: GROUP_ICON_ID,
      code: `e2eLayoutIcon${RUN_KEY}`,
      labelI18n: { en: 'Layout icon group' },
      isTab: false,
      icon: LONG_ICON_URL,
    });
    expectNoGraphqlErrors(createRes.body);
    expect(createRes.body.data.toolsCreateCustomFieldGroup.icon).toBe(LONG_ICON_URL);

    const findRes = await findGroupById(GROUP_ICON_ID);
    expectNoGraphqlErrors(findRes.body);
    expect(findRes.body.data.toolsFindCustomFieldGroupById.icon).toBe(LONG_ICON_URL);
  });

  it('a group saved with headerClasses reads it back unchanged', async () => {
    const createRes = await createGroup({
      id: GROUP_HEADER_CLASSES_ID,
      code: `e2eLayoutHeaderClasses${RUN_KEY}`,
      labelI18n: { en: 'Layout header classes group' },
      isTab: false,
      headerClasses: 'text-base',
    });
    expectNoGraphqlErrors(createRes.body);
    expect(createRes.body.data.toolsCreateCustomFieldGroup.headerClasses).toBe('text-base');

    const findRes = await findGroupById(GROUP_HEADER_CLASSES_ID);
    expectNoGraphqlErrors(findRes.body);
    expect(findRes.body.data.toolsFindCustomFieldGroupById.headerClasses).toBe('text-base');
  });

  it('a definition saved with sort: 2 and classes reads both back', async () => {
    const groupRes = await createGroup({
      id: DEFINITION_GROUP_ID,
      code: `e2eLayoutDefGroup${RUN_KEY}`,
      labelI18n: { en: 'Layout definition host group' },
      isTab: false,
    });
    expectNoGraphqlErrors(groupRes.body);

    const createRes = await createDefinition({
      id: DEFINITION_ID,
      key: `e2eLayoutSortClasses${RUN_KEY}`,
      groupId: DEFINITION_GROUP_ID,
      labelI18n: { en: 'Layout sort/classes definition' },
      type: 'TEXT',
      required: false,
      searchable: false,
      filterable: false,
      sort: 2,
      classes: 'md:col-span-4 mb-4',
    });
    expectNoGraphqlErrors(createRes.body);
    expect(createRes.body.data.toolsCreateCustomFieldDefinition.sort).toBe(2);
    expect(createRes.body.data.toolsCreateCustomFieldDefinition.classes).toBe('md:col-span-4 mb-4');

    const findRes = await findDefinitionById(DEFINITION_ID);
    expectNoGraphqlErrors(findRes.body);
    expect(findRes.body.data.toolsFindCustomFieldDefinitionById.sort).toBe(2);
    expect(findRes.body.data.toolsFindCustomFieldDefinitionById.classes).toBe('md:col-span-4 mb-4');
  });
});
