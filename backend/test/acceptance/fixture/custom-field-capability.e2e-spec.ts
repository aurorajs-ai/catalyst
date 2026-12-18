/**
 * E2E acceptance test — the custom-fields capability, proven end to end on the fixture bounded
 * context (`blueprint/fixture/`), per `openspec/changes/complete-custom-fields-capability/design.md`
 * D9.
 *
 * Strategy: boot the full `AppModule` (real DB, real Drizzle) and drive it over GraphQL with
 * `supertest`, mirroring
 * `business-partner-portal/partner-contact-tenant-scoping.e2e-spec.ts` — the only way to exercise
 * the REAL generated write path (transaction, value service, boot registration) rather than a
 * template assertion or a unit test over regenerable files (design.md D10: "generated output is
 * verified by the e2e … never by unit tests over generated files").
 *
 * The custom-field catalog (one group associated with both `FixtureCustomFieldParent` and
 * `FixtureCustomFieldChild`, one required TEXT, one NUMBER scale 2, one SELECT with two options,
 * one MULTISELECT with two options) is seeded THROUGH the real `tools` GraphQL mutations, not by
 * raw SQL — the whole point of this suite is to exercise
 * `IToolsCustomFieldDefinitionReader`/`IToolsCustomFieldEntityRegistrar` for real (task 5.1's
 * brief). `FixtureCustomFieldParent` uses `i18nStrategy: table`; its create/update requires a
 * `Content-Language` header (`CoreGetContentLanguageObjectService`, boot-cached from
 * `coreLangs` — `en`/`es` are the only active locales, see `lang.providers.ts`). The `tools`
 * aggregates use the EMBEDDED i18n strategy (`labelI18n`), so they need no such header.
 *
 * Cleanup: every row THIS suite creates (fixture parent/child/value/i18n rows, and the tools
 * group/definitions/options it seeds) is deleted in `afterAll`, keyed to this run's own
 * `randomUUID()`s — the dev database is shared with other concurrently-running worktrees/sessions
 * (documented, accepted environment fact — `catalyst-schema-migrations` skill). The
 * `tools_custom_field_entity` rows the boot registration providers write for
 * `FixtureCustomFieldParent`/`FixtureCustomFieldChild` are NOT cleaned up: they are permanent,
 * idempotent framework state (like a migration), not a fixture this suite owns — the same boot
 * providers re-register them (no-op) on every future AppModule boot in this repo.
 *
 * Ordering note: the LAST describe block ("a required definition added after creation") makes a
 * definition associated with both entity types required AFTER the rest of the suite already ran.
 * From that point on every create/update of `FixtureCustomFieldParent`/`FixtureCustomFieldChild`
 * must supply it — so that block is deliberately the final one in the file (Vitest runs `describe`
 * blocks in declaration order within a file).
 */

// Sub-barrel import, not the '@aurora/modules' root barrel — see the tenant-scoping precedent
// for why (`AuthenticationModule` must stay a leaf, HR-MODGRAPH-001).
import { FixtureDrizzleCustomFieldChildCustomFieldValueRepository } from '@app/fixture/custom-field-child/infrastructure/drizzle/fixture-drizzle-custom-field-child-custom-field-value.repository.js';
import { FixtureDrizzleCustomFieldParentCustomFieldValueRepository } from '@app/fixture/custom-field-parent/infrastructure/drizzle/fixture-drizzle-custom-field-parent-custom-field-value.repository.js';
import { JWT_SIGNER, type IJwtSigner } from '@aurora/modules/authentication/domain/ports/index.js';
import {
  AuditingWriter,
  Crypt,
  DRIZZLE_CONNECTION,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
  type RepositoryOptions,
} from '@aurorajs.dev/core-back';
import {
  TOOLS_CUSTOM_FIELD_VALUE_STORE,
  type IToolsCustomFieldValueStore,
  type ToolsCustomFieldValueRow,
} from '@bridges/tools/custom-field/index.js';
import {
  BadRequestException,
  INestApplication,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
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
import { inSystemContext } from '../request-context/system-context.fixture.js';

// ── Permissions ──────────────────────────────────────────────────────────────────────────────
const PARENT_GET = 'fixture.customFieldParent.get';
const PARENT_CREATE = 'fixture.customFieldParent.create';
const PARENT_UPDATE = 'fixture.customFieldParent.update';
const PARENT_DELETE = 'fixture.customFieldParent.delete';
const CHILD_GET = 'fixture.customFieldChild.get';
const CHILD_CREATE = 'fixture.customFieldChild.create';
const CHILD_UPDATE = 'fixture.customFieldChild.update';
const CHILD_UPSERT = 'fixture.customFieldChild.upsert';
const CHILD_DELETE = 'fixture.customFieldChild.delete';
const TOOLS_GROUP_CREATE = 'tools.customFieldGroup.create';
const TOOLS_DEFINITION_CREATE = 'tools.customFieldDefinition.create';
const TOOLS_DEFINITION_UPDATE = 'tools.customFieldDefinition.update';
const TOOLS_DEFINITION_GET = 'tools.customFieldDefinition.get';
const TOOLS_OPTION_CREATE = 'tools.customFieldOption.create';

const RUN_KEY = randomUUID().slice(0, 8);

// ── Custom-field catalog (seeded in beforeAll through the real tools GraphQL API) ──────────────
const GROUP_ID = randomUUID();
const REQ_TEXT_DEF_ID = randomUUID(); // TEXT, required: true
const NUMBER_DEF_ID = randomUUID(); // NUMBER, scale: 2
const SELECT_DEF_ID = randomUUID(); // SELECT, two options
const MULTI_DEF_ID = randomUUID(); // MULTISELECT, two options
const LATE_REQUIRED_DEF_ID = randomUUID(); // created not-required; flipped to required in the LAST describe block
const OPTION_A_ID = randomUUID(); // SELECT_DEF option
const OPTION_B_ID = randomUUID(); // SELECT_DEF option
const MULTI_OPTION_A_ID = randomUUID(); // MULTI_DEF option
const MULTI_OPTION_B_ID = randomUUID(); // MULTI_DEF option

const UNASSOCIATED_GROUP_ID = randomUUID(); // entityTypes: ['SomeOtherEntity'] — never matches fixture
const UNASSOCIATED_DEF_ID = randomUUID();

// add-encrypted-custom-field-type: created directly as required in the LAST describe block, well
// after the group's own required TEXT/LATE_REQUIRED definitions — every row that must satisfy it
// is created inside that same block, so no earlier test in this file is affected.
const ENC_REQ_DEF_ID = randomUUID(); // ENCRYPTED, required: true
const ENC_OPT_DEF_ID = randomUUID(); // ENCRYPTED, required: false
const DATE_DEF_ID = randomUUID(); // DATE, required: false — created by the key-path block

// ── FixtureCustomFieldParent rows ────────────────────────────────────────────────────────────
const PARENT_RW_ID = randomUUID();
const CHILD_HOST_PARENT_ID = randomUUID(); // hosts every FixtureCustomFieldChild row below
const PARENT_CLEARED_REQUIRED_ID = randomUUID();
const PARENT_MISSING_REQUIRED_ID = randomUUID(); // create rejected — must NEVER persist
const PARENT_REQUIRED_NULL_ID = randomUUID(); // required def sent as value: null — must NEVER persist
const PARENT_REQUIRED_EMPTY_ARRAY_ID = randomUUID(); // required def sent as value: [] — must NEVER persist
const PARENT_TEXT_OBJECT_ID = randomUUID(); // TEXT def receives an object — must NEVER persist
const PARENT_UNKNOWN_DEF_ID = randomUUID(); // create rejected — must NEVER persist
const PARENT_UNASSOCIATED_DEF_ID = randomUUID(); // create rejected — must NEVER persist
const PARENT_WRONG_TYPE_ID = randomUUID(); // create rejected — must NEVER persist
const PARENT_FOREIGN_OPTION_ID = randomUUID(); // create rejected — must NEVER persist
const PARENT_DUPLICATE_DEF_ID = randomUUID(); // create rejected — must NEVER persist
const PARENT_BULK_VALID_ID = randomUUID(); // batch item WITHOUT values — must NEVER persist (whole batch rejected)
const PARENT_BULK_INVALID_ID = randomUUID(); // batch item WITH values — must NEVER persist
const PARENT_BULK_NO_VALUES_ID = randomUUID(); // createBatch item with NO customFieldValues key — MUST persist despite a required def existing
const PARENT_TX_ROLLBACK_ID = randomUUID(); // create rejected — must NEVER persist (base or i18n)
const PARENT_TX_ROLLBACK_INSIDE_TX_ID = randomUUID(); // create rejected INSIDE the transaction — must NEVER persist (base, i18n or value)
const PARENT_FILTER_A_ID = randomUUID(); // SELECT_DEF = OPTION_A, valueText contains 'Alpha'
const PARENT_FILTER_B_ID = randomUUID(); // SELECT_DEF = OPTION_B, valueText contains 'Beta'
const PARENT_FILTER_C_ID = randomUUID(); // SELECT_DEF = OPTION_A, valueText contains 'Alpha' too
const PARENT_LATE_ID = randomUUID();
const PARENT_DELETE_ID = randomUUID(); // deleted by id — value rows must cascade (T-163 fix 1)
const PARENT_ENCRYPTED_ID = randomUUID(); // encrypted write/read/decrypt round trip
const PARENT_ENCRYPTED_WRONG_TYPE_ID = randomUUID(); // create rejected — must NEVER persist
const PARENT_ORDER_ALPHA_ID = randomUUID(); // name sorts before PARENT_ORDER_ZULU_ID's
const PARENT_ORDER_ZULU_ID = randomUUID(); // name sorts after PARENT_ORDER_ALPHA_ID's
const PARENT_SELF_ORDER_ALPHA_ID = randomUUID(); // parent's own list: name sorts before ZULU's
const PARENT_SELF_ORDER_ZULU_ID = randomUUID(); // parent's own list: name sorts after ALPHA's

// ── FixtureCustomFieldChild rows ─────────────────────────────────────────────────────────────
const CHILD_RW_ID = randomUUID();
const CHILD_CLEARED_REQUIRED_ID = randomUUID();
const CHILD_MISSING_REQUIRED_ID = randomUUID(); // create rejected — must NEVER persist
const CHILD_BULK_NO_VALUES_ID = randomUUID(); // createBatch item with NO customFieldValues key — MUST persist despite a required def existing
const CHILD_UNKNOWN_DEF_ID = randomUUID(); // create rejected — must NEVER persist
const CHILD_UNASSOCIATED_DEF_ID = randomUUID(); // create rejected — must NEVER persist
const CHILD_WRONG_TYPE_ID = randomUUID(); // create rejected — must NEVER persist
const CHILD_FOREIGN_OPTION_ID = randomUUID(); // create rejected — must NEVER persist
const CHILD_DUPLICATE_DEF_ID = randomUUID(); // create rejected — must NEVER persist
const CHILD_BULK_VALID_ID = randomUUID(); // batch item WITHOUT values — must NEVER persist
const CHILD_BULK_INVALID_ID = randomUUID(); // batch item WITH values — must NEVER persist
const CHILD_UPSERT_REJECTED_ID = randomUUID(); // upsert with values rejected — must NEVER persist
const CHILD_TX_ROLLBACK_ID = randomUUID(); // create rejected — must NEVER persist
const CHILD_TX_ROLLBACK_INSIDE_TX_ID = randomUUID(); // create rejected INSIDE the transaction — must NEVER persist
const CHILD_FILTER_A_ID = randomUUID();
const CHILD_FILTER_B_ID = randomUUID();
const CHILD_LATE_ID = randomUUID();
const CHILD_DELETE_ID = randomUUID(); // deleted by id — value rows must cascade (T-163 fix 1)
const CHILD_ENCRYPTED_ID = randomUUID(); // encrypted write/read/decrypt round trip
const CHILD_ORDER_ALPHA_ID = randomUUID(); // hosted by PARENT_ORDER_ALPHA_ID
const CHILD_ORDER_ZULU_ID = randomUUID(); // hosted by PARENT_ORDER_ZULU_ID
const CHILD_KEY_PATH_ID = randomUUID(); // values written and read through TOOLS_CUSTOM_FIELD_VALUE_STORE
const CHILD_KEY_PATH_ROLLBACK_ID = randomUUID(); // key-path write rolled back by its caller's transaction

const ACCOUNT_ID = randomUUID();

// ── T-163 fix 5: repository overrides that fail INSIDE the transaction ─────────────────────────
//
// The generated create/update writes the parent row and then saves the values through the tools
// value store, all inside ONE `db.transaction`; the store validates (duplicate check, definition
// resolution, type routing, option membership, required check) before its first value write.
// Every value-row column is either unconstrained at the DB level (`text`, unbounded `numeric`,
// `boolean`) or a SOFT reference (`definitionId` carries no FK) — by design, there is no
// realistic client-supplied payload that passes that validation and then still violates a DB
// constraint on the value INSERT. That makes a genuine "DB constraint violation after the parent
// row is written" unreachable from the outside, so this suite takes the documented fallback:
// override the value repository's `upsert` with a subclass that throws for ONE sentinel
// parent/child id, delegating to the real implementation (`super.upsert(...)`) for every other id
// — including every other test in this file, which is why sharing the ONE `app` booted in
// `beforeAll` below is safe. The thrown error surfaces exactly like a real mid-write DB failure
// would: uncaught, inside the open transaction, after the parent (and — for the table-i18n
// parent — its companion) row was already inserted by the SAME transaction.
@Injectable()
class FailingParentCustomFieldValueRepository extends FixtureDrizzleCustomFieldParentCustomFieldValueRepository {
  constructor(
    @Inject(DRIZZLE_CONNECTION) db: DrizzleDatabaseLike,
    criteria: DrizzleCriteria,
    auditingWriter: AuditingWriter,
  ) {
    super(db, criteria, auditingWriter);
  }

  override async upsert(
    itemId: string,
    row: ToolsCustomFieldValueRow,
    repositoryOptions?: RepositoryOptions,
  ): Promise<void> {
    if (itemId === PARENT_TX_ROLLBACK_INSIDE_TX_ID) {
      throw new Error(
        'T-163 fix 5: simulated DB failure on the value INSERT, inside the open transaction',
      );
    }
    return super.upsert(itemId, row, repositoryOptions);
  }
}

@Injectable()
class FailingChildCustomFieldValueRepository extends FixtureDrizzleCustomFieldChildCustomFieldValueRepository {
  constructor(
    @Inject(DRIZZLE_CONNECTION) db: DrizzleDatabaseLike,
    criteria: DrizzleCriteria,
    auditingWriter: AuditingWriter,
  ) {
    super(db, criteria, auditingWriter);
  }

  override async upsert(
    itemId: string,
    row: ToolsCustomFieldValueRow,
    repositoryOptions?: RepositoryOptions,
  ): Promise<void> {
    if (itemId === CHILD_TX_ROLLBACK_INSIDE_TX_ID) {
      throw new Error(
        'T-163 fix 5: simulated DB failure on the value INSERT, inside the open transaction',
      );
    }
    return super.upsert(itemId, row, repositoryOptions);
  }
}

type Row = Record<string, unknown>;

async function selectRows(db: NodePgDatabase, query: SQL): Promise<Row[]> {
  const { rows } = await db.execute<Row>(query);
  return rows;
}

/** `sql.join` takes SQL chunks, not raw values — this parameterizes each id and joins them for
 * a safe `IN (...)` clause. */
function sqlIdList(ids: string[]): SQL {
  return sql.join(
    ids.map((id) => sql`${id}`),
    sql`, `,
  );
}

/** Asserts the GraphQL error shape thrown by the generated write path (never "some error came back"). */
function expectGraphqlRejection(
  body: { errors?: { extensions?: { originalError?: Record<string, unknown> } }[] },
  statusCode: number,
  translation?: string,
): void {
  const originalError = body.errors?.[0]?.extensions?.originalError;
  expect(originalError).toBeDefined();
  expect(originalError?.statusCode).toBe(statusCode);
  if (translation) expect(originalError?.translation).toBe(translation);
}

describe('fixture — custom-field capability end to end (e2e)', () => {
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let jwtSigner: IJwtSigner;
  let tmpKeysDir: string;
  let token: string;

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-custom-field-keys-'));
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
    })
      // T-163 fix 5 — see the class comments above for why this override is inert for every id
      // other than the two dedicated sentinels below.
      .overrideProvider(FixtureDrizzleCustomFieldParentCustomFieldValueRepository)
      .useClass(FailingParentCustomFieldValueRepository)
      .overrideProvider(FixtureDrizzleCustomFieldChildCustomFieldValueRepository)
      .useClass(FailingChildCustomFieldValueRepository)
      .compile();

    app = moduleRef.createNestApplication();
    await app.listen(0, '127.0.0.1');

    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });
    jwtSigner = moduleRef.get(JWT_SIGNER, { strict: false });

    const dPermissions = JSON.stringify({
      all: [
        PARENT_GET,
        PARENT_CREATE,
        PARENT_UPDATE,
        PARENT_DELETE,
        CHILD_GET,
        CHILD_CREATE,
        CHILD_UPDATE,
        CHILD_UPSERT,
        CHILD_DELETE,
        TOOLS_GROUP_CREATE,
        TOOLS_DEFINITION_CREATE,
        TOOLS_DEFINITION_UPDATE,
        TOOLS_DEFINITION_GET,
        TOOLS_OPTION_CREATE,
      ],
    });
    await db.execute(sql`
      INSERT INTO iam_account
        (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
      VALUES (
        ${ACCOUNT_ID}, 'USER', ${`e2e-custom-field-${RUN_KEY}@test.local`}, ${`e2e-custom-field-${RUN_KEY}`},
        true, ${randomUUID()}, ARRAY[]::varchar[], ${dPermissions}::jsonb,
        ARRAY[]::uuid[], NOW()
      )
    `);

    token = (await createAccessTokenFixture(db, jwtSigner, { accountId: ACCOUNT_ID })).token;

    // ── Seed the custom-field catalog through the REAL tools GraphQL API ────────────────────
    await toolsRequest(
      `mutation ($payload: ToolsCreateCustomFieldGroupInput!) {
        toolsCreateCustomFieldGroup(payload: $payload) { id }
      }`,
      {
        payload: {
          id: GROUP_ID,
          code: `e2eFixtureGroup${RUN_KEY}`,
          labelI18n: { en: 'E2E Fixture Group' },
          entityTypes: ['FixtureCustomFieldParent', 'FixtureCustomFieldChild'],
          isTab: false,
        },
      },
    ).expect((res) => expectNoGraphqlErrors(res.body));

    await toolsRequest(
      `mutation ($payload: ToolsCreateCustomFieldGroupInput!) {
        toolsCreateCustomFieldGroup(payload: $payload) { id }
      }`,
      {
        payload: {
          id: UNASSOCIATED_GROUP_ID,
          code: `e2eUnassocGroup${RUN_KEY}`,
          labelI18n: { en: 'E2E Unassociated Group' },
          entityTypes: ['SomeOtherEntityNeverFixture'],
          isTab: false,
        },
      },
    ).expect((res) => expectNoGraphqlErrors(res.body));

    const createDefinition = async (payload: {
      id: string;
      key: string;
      groupId: string;
      type: string;
      scale?: number;
      required: boolean;
    }) => {
      await toolsRequest(
        `mutation ($payload: ToolsCreateCustomFieldDefinitionInput!) {
          toolsCreateCustomFieldDefinition(payload: $payload) { id }
        }`,
        {
          payload: {
            ...payload,
            labelI18n: { en: payload.key },
            searchable: false,
            filterable: false,
          },
        },
      ).expect((res) => expectNoGraphqlErrors(res.body));
    };

    await createDefinition({
      id: REQ_TEXT_DEF_ID,
      key: `e2eReqText${RUN_KEY}`,
      groupId: GROUP_ID,
      type: 'TEXT',
      required: true,
    });
    await createDefinition({
      id: NUMBER_DEF_ID,
      key: `e2eNumber${RUN_KEY}`,
      groupId: GROUP_ID,
      type: 'NUMBER',
      scale: 2,
      required: false,
    });
    await createDefinition({
      id: SELECT_DEF_ID,
      key: `e2eSelect${RUN_KEY}`,
      groupId: GROUP_ID,
      type: 'SELECT',
      required: false,
    });
    await createDefinition({
      id: MULTI_DEF_ID,
      key: `e2eMulti${RUN_KEY}`,
      groupId: GROUP_ID,
      type: 'MULTISELECT',
      required: false,
    });
    // Not required YET — flipped to required: true in the LAST describe block below.
    await createDefinition({
      id: LATE_REQUIRED_DEF_ID,
      key: `e2eLateRequired${RUN_KEY}`,
      groupId: GROUP_ID,
      type: 'TEXT',
      required: false,
    });
    await createDefinition({
      id: UNASSOCIATED_DEF_ID,
      key: `e2eUnassocDef${RUN_KEY}`,
      groupId: UNASSOCIATED_GROUP_ID,
      type: 'TEXT',
      required: false,
    });

    const createOption = async (id: string, definitionId: string, code: string) => {
      await toolsRequest(
        `mutation ($payload: ToolsCreateCustomFieldOptionInput!) {
          toolsCreateCustomFieldOption(payload: $payload) { id }
        }`,
        { payload: { id, definitionId, code, labelI18n: { en: code } } },
      ).expect((res) => expectNoGraphqlErrors(res.body));
    };

    await createOption(OPTION_A_ID, SELECT_DEF_ID, `optA${RUN_KEY}`);
    await createOption(OPTION_B_ID, SELECT_DEF_ID, `optB${RUN_KEY}`);
    await createOption(MULTI_OPTION_A_ID, MULTI_DEF_ID, `moptA${RUN_KEY}`);
    await createOption(MULTI_OPTION_B_ID, MULTI_DEF_ID, `moptB${RUN_KEY}`);

    // A parent every FixtureCustomFieldChild row below can reference via parentId (satisfies
    // the required TEXT definition — the parent's own custom-field write path is atomic too).
    await createParent(CHILD_HOST_PARENT_ID, `hostParent${RUN_KEY}`, 'Child host parent', [
      { definitionId: REQ_TEXT_DEF_ID, value: 'host-required' },
    ]).expect((res) => expectNoGraphqlErrors(res.body));
  }, 60_000);

  /** COMPLETE-ON-FAILURE cleanup (mirrors the tenant-scoping precedent) — every delete is
   * attempted even if an earlier one fails, so a single unexpected leftover row never hides the
   * rest, and `app.close()` always runs. FK order: value rows → child rows → parent i18n rows →
   * parent rows → tools options → tools definitions → tools groups → the account. */
  afterAll(async () => {
    if (db) await deleteAccessTokenFixtures(db);
    const failures: string[] = [];
    const allParentIds = [
      PARENT_RW_ID,
      CHILD_HOST_PARENT_ID,
      PARENT_CLEARED_REQUIRED_ID,
      PARENT_MISSING_REQUIRED_ID,
      PARENT_REQUIRED_NULL_ID,
      PARENT_REQUIRED_EMPTY_ARRAY_ID,
      PARENT_TEXT_OBJECT_ID,
      PARENT_UNKNOWN_DEF_ID,
      PARENT_UNASSOCIATED_DEF_ID,
      PARENT_WRONG_TYPE_ID,
      PARENT_FOREIGN_OPTION_ID,
      PARENT_DUPLICATE_DEF_ID,
      PARENT_BULK_VALID_ID,
      PARENT_BULK_INVALID_ID,
      PARENT_BULK_NO_VALUES_ID,
      PARENT_TX_ROLLBACK_ID,
      PARENT_TX_ROLLBACK_INSIDE_TX_ID,
      PARENT_FILTER_A_ID,
      PARENT_FILTER_B_ID,
      PARENT_FILTER_C_ID,
      PARENT_LATE_ID,
      PARENT_DELETE_ID,
      PARENT_ENCRYPTED_ID,
      PARENT_ENCRYPTED_WRONG_TYPE_ID,
      PARENT_ORDER_ALPHA_ID,
      PARENT_ORDER_ZULU_ID,
      PARENT_SELF_ORDER_ALPHA_ID,
      PARENT_SELF_ORDER_ZULU_ID,
    ];
    const allChildIds = [
      CHILD_RW_ID,
      CHILD_CLEARED_REQUIRED_ID,
      CHILD_MISSING_REQUIRED_ID,
      CHILD_BULK_NO_VALUES_ID,
      CHILD_UNKNOWN_DEF_ID,
      CHILD_UNASSOCIATED_DEF_ID,
      CHILD_WRONG_TYPE_ID,
      CHILD_FOREIGN_OPTION_ID,
      CHILD_DUPLICATE_DEF_ID,
      CHILD_BULK_VALID_ID,
      CHILD_BULK_INVALID_ID,
      CHILD_UPSERT_REJECTED_ID,
      CHILD_TX_ROLLBACK_ID,
      CHILD_TX_ROLLBACK_INSIDE_TX_ID,
      CHILD_FILTER_A_ID,
      CHILD_FILTER_B_ID,
      CHILD_LATE_ID,
      CHILD_DELETE_ID,
      CHILD_ENCRYPTED_ID,
      CHILD_ORDER_ALPHA_ID,
      CHILD_ORDER_ZULU_ID,
      CHILD_KEY_PATH_ID,
      CHILD_KEY_PATH_ROLLBACK_ID,
    ];

    if (db) {
      const statements: SQL[] = [
        sql`DELETE FROM fixture_custom_field_child_custom_field_value WHERE custom_field_child_id IN (${sqlIdList(allChildIds)})`,
        sql`DELETE FROM fixture_custom_field_child WHERE id IN (${sqlIdList(allChildIds)})`,
        sql`DELETE FROM fixture_custom_field_parent_custom_field_value WHERE custom_field_parent_id IN (${sqlIdList(allParentIds)})`,
        sql`DELETE FROM fixture_custom_field_parent_i18n WHERE custom_field_parent_id IN (${sqlIdList(allParentIds)})`,
        sql`DELETE FROM fixture_custom_field_parent WHERE id IN (${sqlIdList(allParentIds)})`,
        sql`DELETE FROM tools_custom_field_option WHERE id IN (${OPTION_A_ID}, ${OPTION_B_ID}, ${MULTI_OPTION_A_ID}, ${MULTI_OPTION_B_ID})`,
        sql`DELETE FROM tools_custom_field_definition WHERE id IN (${REQ_TEXT_DEF_ID}, ${NUMBER_DEF_ID}, ${SELECT_DEF_ID}, ${MULTI_DEF_ID}, ${LATE_REQUIRED_DEF_ID}, ${UNASSOCIATED_DEF_ID}, ${ENC_REQ_DEF_ID}, ${ENC_OPT_DEF_ID}, ${DATE_DEF_ID})`,
        sql`DELETE FROM tools_custom_field_group WHERE id IN (${GROUP_ID}, ${UNASSOCIATED_GROUP_ID})`,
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

  // ── Request builders ─────────────────────────────────────────────────────────────────────
  function toolsRequest(query: string, variables?: Record<string, unknown>) {
    return request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json')
      .send({ query, variables });
  }

  // Parent create/update need `Content-Language` (i18nStrategy: table) — the child and the tools
  // aggregates ignore the header, so reusing it everywhere is harmless.
  function parentRequest(query: string, variables?: Record<string, unknown>) {
    return request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json')
      .set('Content-Language', 'en')
      .send({ query, variables });
  }

  // The child aggregate carries no i18n at all — no `Content-Language` header needed. Reuses
  // the same request shape as `toolsRequest`.
  const childRequest = toolsRequest;

  function expectNoGraphqlErrors(body: { errors?: unknown[] }): void {
    expect(body.errors).toBeUndefined();
  }

  function createParent(
    id: string,
    code: string,
    name: string,
    customFieldValues?: { definitionId: string; value: unknown }[],
  ) {
    return parentRequest(
      `mutation ($payload: FixtureCreateCustomFieldParentInput!) {
        fixtureCreateCustomFieldParent(payload: $payload) {
          id code name
          customFieldValues { id definitionId valueText valueNumber valueOptionId valueOptionIds }
        }
      }`,
      { payload: { id, code, name, customFieldValues } },
    );
  }

  function updateParentById(payload: Record<string, unknown>) {
    return parentRequest(
      `mutation ($payload: FixtureUpdateCustomFieldParentByIdInput!) {
        fixtureUpdateCustomFieldParentById(payload: $payload) {
          id code name
          customFieldValues { id definitionId valueText valueNumber valueOptionId valueOptionIds }
        }
      }`,
      { payload },
    );
  }

  function findParentById(id: string, withCustomFieldValues = true) {
    return parentRequest(
      `query ($id: ID, $constraint: QueryStatementInput) {
        fixtureFindCustomFieldParentById(id: $id, constraint: $constraint) {
          id code name
          customFieldValues { id definitionId valueText valueNumber valueOptionId valueOptionIds }
        }
      }`,
      {
        id,
        constraint: withCustomFieldValues ? { relations: { customFieldValues: true } } : {},
      },
    );
  }

  function createChild(
    id: string,
    parentId: string,
    code: string,
    name: string,
    customFieldValues?: { definitionId: string; value: unknown }[],
  ) {
    return childRequest(
      `mutation ($payload: FixtureCreateCustomFieldChildInput!) {
        fixtureCreateCustomFieldChild(payload: $payload) {
          id code name
          customFieldValues { id definitionId valueText valueNumber valueOptionId valueOptionIds }
        }
      }`,
      { payload: { id, parentId, code, name, customFieldValues } },
    );
  }

  function updateChildById(payload: Record<string, unknown>) {
    return childRequest(
      `mutation ($payload: FixtureUpdateCustomFieldChildByIdInput!) {
        fixtureUpdateCustomFieldChildById(payload: $payload) {
          id code name
          customFieldValues { id definitionId valueText valueNumber valueOptionId valueOptionIds }
        }
      }`,
      { payload },
    );
  }

  function findChildById(id: string) {
    return childRequest(
      `query ($id: ID, $constraint: QueryStatementInput) {
        fixtureFindCustomFieldChildById(id: $id, constraint: $constraint) {
          id code name
          customFieldValues { id definitionId valueText valueNumber valueOptionId valueOptionIds }
        }
      }`,
      { id, constraint: { relations: { customFieldValues: true } } },
    );
  }

  // Deleting via the FALLBACK language (APP_FALLBACK_LANG=es, backend/.env) is what deletes the
  // whole aggregate — base row + every i18n companion (design.md D7, see the handler's own
  // `isFallbackLang` branch). `parentRequest` pins 'en', which is NOT the fallback here, and
  // would only delete that one translation's companion row.
  function deleteParentById(id: string) {
    return request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json')
      .set('Content-Language', 'es')
      .send({
        query: `mutation ($id: ID!) {
          fixtureDeleteCustomFieldParentById(id: $id) { id }
        }`,
        variables: { id },
      });
  }

  function deleteChildById(id: string) {
    return childRequest(
      `mutation ($id: ID!) {
        fixtureDeleteCustomFieldChildById(id: $id) { id }
      }`,
      { id },
    );
  }

  // T-163 fix 2: the CREATE mutation is ALSO the add-translation entry point for the table i18n
  // strategy (the create SERVICE reuses the existing base row when `id` already exists) — `code`
  // is ignored by the service on that branch but still required by the SDL input, so any value
  // is fine here.
  function createParentTranslation(
    id: string,
    langHeader: string,
    name: string,
    customFieldValues?: { definitionId: string; value: unknown }[],
  ) {
    return request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json')
      .set('Content-Language', langHeader)
      .send({
        query: `mutation ($payload: FixtureCreateCustomFieldParentInput!) {
          fixtureCreateCustomFieldParent(payload: $payload) {
            id code name
            customFieldValues { id definitionId valueText valueNumber valueOptionId valueOptionIds }
          }
        }`,
        variables: { payload: { id, code: 'ignored-on-translation', name, customFieldValues } },
      });
  }

  // ════════════════════════════════════════════════════════════════════════════════════════
  // 5.2 — write / read
  // ════════════════════════════════════════════════════════════════════════════════════════
  describe('write and read — create persists parent + values, update upserts/nulls/leaves-untouched', () => {
    it('FixtureCustomFieldParent: create with values, then find-by-id returns typed rows (NUMBER rounded)', async () => {
      const createRes = await createParent(PARENT_RW_ID, `rw-parent-${RUN_KEY}`, 'RW Parent', [
        { definitionId: REQ_TEXT_DEF_ID, value: 'Alpha original' },
        { definitionId: NUMBER_DEF_ID, value: 33.3333 },
        { definitionId: SELECT_DEF_ID, value: OPTION_A_ID },
        { definitionId: MULTI_DEF_ID, value: [MULTI_OPTION_A_ID, MULTI_OPTION_B_ID] },
      ]);
      expectNoGraphqlErrors(createRes.body);
      expect(createRes.body.data.fixtureCreateCustomFieldParent.id).toBe(PARENT_RW_ID);

      const findRes = await findParentById(PARENT_RW_ID);
      expectNoGraphqlErrors(findRes.body);
      const values = findRes.body.data.fixtureFindCustomFieldParentById.customFieldValues as {
        definitionId: string;
        valueText: string | null;
        // The backend formats a `decimal` custom field to a JS number on read
        // (`DecimalTypeHandler.format`).
        valueNumber: number | null;
        valueOptionId: string | null;
        valueOptionIds: string[] | null;
      }[];
      expect(values).toHaveLength(4);

      const byDef = Object.fromEntries(values.map((v) => [v.definitionId, v]));
      expect(byDef[REQ_TEXT_DEF_ID].valueText).toBe('Alpha original');
      expect(byDef[NUMBER_DEF_ID].valueNumber).toBe(33.33); // rounded to scale: 2
      expect(byDef[SELECT_DEF_ID].valueOptionId).toBe(OPTION_A_ID);
      expect(new Set(byDef[MULTI_DEF_ID].valueOptionIds)).toEqual(
        new Set([MULTI_OPTION_A_ID, MULTI_OPTION_B_ID]),
      );

      const dbRows = await selectRows(
        db,
        sql`SELECT count(*)::int AS n FROM fixture_custom_field_parent_custom_field_value WHERE custom_field_parent_id = ${PARENT_RW_ID}`,
      );
      expect(dbRows[0]['n']).toBe(4);
    });

    it('FixtureCustomFieldParent: update upserts a resubmitted value, nulls delete, unsubmitted stays untouched', async () => {
      const updateRes = await updateParentById({
        id: PARENT_RW_ID,
        customFieldValues: [
          { definitionId: REQ_TEXT_DEF_ID, value: 'Alpha updated' }, // upsert
          { definitionId: SELECT_DEF_ID, value: OPTION_B_ID }, // upsert
          { definitionId: MULTI_DEF_ID, value: null }, // delete
          // NUMBER_DEF_ID is not submitted — must stay untouched
        ],
      });
      expectNoGraphqlErrors(updateRes.body);

      const findRes = await findParentById(PARENT_RW_ID);
      const values = findRes.body.data.fixtureFindCustomFieldParentById.customFieldValues as {
        definitionId: string;
        valueText: string | null;
        valueNumber: number | null; // formatted to a JS number — see the create test above
        valueOptionId: string | null;
      }[];
      expect(values).toHaveLength(3); // MULTI_DEF_ID row deleted
      const byDef = Object.fromEntries(values.map((v) => [v.definitionId, v]));
      expect(byDef[REQ_TEXT_DEF_ID].valueText).toBe('Alpha updated');
      expect(byDef[SELECT_DEF_ID].valueOptionId).toBe(OPTION_B_ID);
      expect(byDef[NUMBER_DEF_ID].valueNumber).toBe(33.33); // untouched
      expect(byDef[MULTI_DEF_ID]).toBeUndefined();

      // The resubmitted REQ_TEXT_DEF_ID value updated its OWN row — no duplicate.
      const reqTextRows = await selectRows(
        db,
        sql`SELECT count(*)::int AS n FROM fixture_custom_field_parent_custom_field_value WHERE custom_field_parent_id = ${PARENT_RW_ID} AND definition_id = ${REQ_TEXT_DEF_ID}`,
      );
      expect(reqTextRows[0]['n']).toBe(1);
    });

    it('FixtureCustomFieldChild: create with values, then find-by-id returns typed rows (NUMBER rounded)', async () => {
      const createRes = await createChild(
        CHILD_RW_ID,
        CHILD_HOST_PARENT_ID,
        `rw-child-${RUN_KEY}`,
        'RW Child',
        [
          { definitionId: REQ_TEXT_DEF_ID, value: 'Child Alpha original' },
          { definitionId: NUMBER_DEF_ID, value: 15.678 },
          { definitionId: SELECT_DEF_ID, value: OPTION_A_ID },
          { definitionId: MULTI_DEF_ID, value: [MULTI_OPTION_A_ID] },
        ],
      );
      expectNoGraphqlErrors(createRes.body);
      expect(createRes.body.data.fixtureCreateCustomFieldChild.id).toBe(CHILD_RW_ID);

      const findRes = await findChildById(CHILD_RW_ID);
      expectNoGraphqlErrors(findRes.body);
      const values = findRes.body.data.fixtureFindCustomFieldChildById.customFieldValues as {
        definitionId: string;
        valueText: string | null;
        valueNumber: number | null; // formatted to a JS number — see the parent create test above
        valueOptionId: string | null;
        valueOptionIds: string[] | null;
      }[];
      expect(values).toHaveLength(4);
      const byDef = Object.fromEntries(values.map((v) => [v.definitionId, v]));
      expect(byDef[REQ_TEXT_DEF_ID].valueText).toBe('Child Alpha original');
      expect(byDef[NUMBER_DEF_ID].valueNumber).toBe(15.68); // rounded to scale: 2
      expect(byDef[SELECT_DEF_ID].valueOptionId).toBe(OPTION_A_ID);
      expect(byDef[MULTI_DEF_ID].valueOptionIds).toEqual([MULTI_OPTION_A_ID]);
    });

    it('FixtureCustomFieldChild: update upserts a resubmitted value, nulls delete, unsubmitted stays untouched', async () => {
      const updateRes = await updateChildById({
        id: CHILD_RW_ID,
        customFieldValues: [
          { definitionId: REQ_TEXT_DEF_ID, value: 'Child Alpha updated' },
          { definitionId: SELECT_DEF_ID, value: null }, // delete (SELECT_DEF not required)
          // NUMBER_DEF_ID and MULTI_DEF_ID not submitted — untouched
        ],
      });
      expectNoGraphqlErrors(updateRes.body);

      const findRes = await findChildById(CHILD_RW_ID);
      const values = findRes.body.data.fixtureFindCustomFieldChildById.customFieldValues as {
        definitionId: string;
        valueText: string | null;
        valueOptionId: string | null;
        valueOptionIds: string[] | null;
      }[];
      expect(values).toHaveLength(3); // SELECT_DEF_ID row deleted
      const byDef = Object.fromEntries(values.map((v) => [v.definitionId, v]));
      expect(byDef[REQ_TEXT_DEF_ID].valueText).toBe('Child Alpha updated');
      expect(byDef[SELECT_DEF_ID]).toBeUndefined();
      expect(byDef[MULTI_DEF_ID].valueOptionIds).toEqual([MULTI_OPTION_A_ID]); // untouched
    });

    it('FixtureCustomFieldParent: an update touching only a static field, with NO customFieldValues, succeeds when the required value is already persisted (T-163 fix 6b)', async () => {
      const res = await updateParentById({ id: PARENT_RW_ID, name: 'RW Parent renamed' });
      expectNoGraphqlErrors(res.body);
      expect(res.body.data.fixtureUpdateCustomFieldParentById.name).toBe('RW Parent renamed');

      // The required value, persisted by an earlier test in this block, is untouched.
      const findRes = await findParentById(PARENT_RW_ID);
      const values = findRes.body.data.fixtureFindCustomFieldParentById.customFieldValues as {
        definitionId: string;
        valueText: string | null;
      }[];
      const byDef = Object.fromEntries(values.map((v) => [v.definitionId, v]));
      expect(byDef[REQ_TEXT_DEF_ID].valueText).toBe('Alpha updated');
    });

    it('FixtureCustomFieldChild: an update touching only a static field, with NO customFieldValues, succeeds when the required value is already persisted (T-163 fix 6b)', async () => {
      const res = await updateChildById({ id: CHILD_RW_ID, name: 'RW Child renamed' });
      expectNoGraphqlErrors(res.body);
      expect(res.body.data.fixtureUpdateCustomFieldChildById.name).toBe('RW Child renamed');

      const findRes = await findChildById(CHILD_RW_ID);
      const values = findRes.body.data.fixtureFindCustomFieldChildById.customFieldValues as {
        definitionId: string;
        valueText: string | null;
      }[];
      const byDef = Object.fromEntries(values.map((v) => [v.definitionId, v]));
      expect(byDef[REQ_TEXT_DEF_ID].valueText).toBe('Child Alpha updated');
    });
  });

  // ════════════════════════════════════════════════════════════════════════════════════════
  // 5.2b — delete by id cascades to the custom-field value rows (T-163 fix 1)
  // ════════════════════════════════════════════════════════════════════════════════════════
  describe('delete by id cascades to custom field values (T-163 fix 1)', () => {
    it('FixtureCustomFieldParent: delete by id succeeds (200) and leaves 0 value rows (ON DELETE CASCADE)', async () => {
      const createRes = await createParent(
        PARENT_DELETE_ID,
        `delete-parent-${RUN_KEY}`,
        'Delete me',
        [
          { definitionId: REQ_TEXT_DEF_ID, value: 'about to be deleted' },
          { definitionId: NUMBER_DEF_ID, value: 1 },
        ],
      );
      expectNoGraphqlErrors(createRes.body);

      const beforeRows = await selectRows(
        db,
        sql`SELECT count(*)::int AS n FROM fixture_custom_field_parent_custom_field_value WHERE custom_field_parent_id = ${PARENT_DELETE_ID}`,
      );
      expect(beforeRows[0]['n']).toBe(2);

      const deleteRes = await deleteParentById(PARENT_DELETE_ID);
      expect(deleteRes.status).toBe(200);
      expectNoGraphqlErrors(deleteRes.body);
      expect(deleteRes.body.data.fixtureDeleteCustomFieldParentById.id).toBe(PARENT_DELETE_ID);

      const afterValueRows = await selectRows(
        db,
        sql`SELECT count(*)::int AS n FROM fixture_custom_field_parent_custom_field_value WHERE custom_field_parent_id = ${PARENT_DELETE_ID}`,
      );
      expect(afterValueRows[0]['n']).toBe(0);

      const afterParentRows = await selectRows(
        db,
        sql`SELECT id FROM fixture_custom_field_parent WHERE id = ${PARENT_DELETE_ID}`,
      );
      expect(afterParentRows).toHaveLength(0);
    });

    it('FixtureCustomFieldChild: delete by id succeeds (200) and leaves 0 value rows (ON DELETE CASCADE)', async () => {
      const createRes = await createChild(
        CHILD_DELETE_ID,
        CHILD_HOST_PARENT_ID,
        `delete-child-${RUN_KEY}`,
        'Delete me too',
        [
          { definitionId: REQ_TEXT_DEF_ID, value: 'about to be deleted' },
          { definitionId: NUMBER_DEF_ID, value: 2 },
        ],
      );
      expectNoGraphqlErrors(createRes.body);

      const beforeRows = await selectRows(
        db,
        sql`SELECT count(*)::int AS n FROM fixture_custom_field_child_custom_field_value WHERE custom_field_child_id = ${CHILD_DELETE_ID}`,
      );
      expect(beforeRows[0]['n']).toBe(2);

      const deleteRes = await deleteChildById(CHILD_DELETE_ID);
      expect(deleteRes.status).toBe(200);
      expectNoGraphqlErrors(deleteRes.body);
      expect(deleteRes.body.data.fixtureDeleteCustomFieldChildById.id).toBe(CHILD_DELETE_ID);

      const afterValueRows = await selectRows(
        db,
        sql`SELECT count(*)::int AS n FROM fixture_custom_field_child_custom_field_value WHERE custom_field_child_id = ${CHILD_DELETE_ID}`,
      );
      expect(afterValueRows[0]['n']).toBe(0);

      const afterChildRows = await selectRows(
        db,
        sql`SELECT id FROM fixture_custom_field_child WHERE id = ${CHILD_DELETE_ID}`,
      );
      expect(afterChildRows).toHaveLength(0);
    });
  });

  // ════════════════════════════════════════════════════════════════════════════════════════
  // 5.2c — add-translation resulting-state semantics (T-163 fix 2)
  // ════════════════════════════════════════════════════════════════════════════════════════
  describe('add-translation to an existing table-i18n hasCustomFields record (T-163 fix 2)', () => {
    it('add a translation (es) to PARENT_RW_ID, which already holds its required value, without customFieldValues — succeeds, values unchanged', async () => {
      const beforeRes = await findParentById(PARENT_RW_ID);
      expectNoGraphqlErrors(beforeRes.body);
      const beforeValues = beforeRes.body.data.fixtureFindCustomFieldParentById.customFieldValues;
      expect(beforeValues.length).toBeGreaterThan(0);

      // Adding a translation re-enters the create handler; the values must be checked in
      // 'update' mode (merged with what is stored), or the required definition already on the
      // row would be reported missing because no customFieldValues were submitted.
      const translationRes = await createParentTranslation(PARENT_RW_ID, 'es', 'RW Parent (es)');
      expectNoGraphqlErrors(translationRes.body);
      expect(translationRes.body.data.fixtureCreateCustomFieldParent.id).toBe(PARENT_RW_ID);

      const afterRes = await findParentById(PARENT_RW_ID);
      const afterValues = afterRes.body.data.fixtureFindCustomFieldParentById.customFieldValues;
      expect(afterValues).toEqual(beforeValues);
    });
  });

  // ════════════════════════════════════════════════════════════════════════════════════════
  // 5.3 — rejections (each must leave nothing written)
  // ════════════════════════════════════════════════════════════════════════════════════════
  describe('rejections leave nothing written', () => {
    describe('FixtureCustomFieldParent', () => {
      it('create: missing required value is rejected (400), nothing persisted', async () => {
        const res = await createParent(PARENT_MISSING_REQUIRED_ID, `missing-req-${RUN_KEY}`, 'X', [
          { definitionId: NUMBER_DEF_ID, value: 1 },
        ]);
        expectGraphqlRejection(res.body, 400, 'tools.error.customFieldValueRequired');
        const rows = await selectRows(
          db,
          sql`SELECT id FROM fixture_custom_field_parent WHERE id = ${PARENT_MISSING_REQUIRED_ID}`,
        );
        expect(rows).toHaveLength(0);
      });

      it('create: a required definition explicitly sent as value: null is rejected (400), nothing persisted (T-163 fix 6a)', async () => {
        const res = await createParent(PARENT_REQUIRED_NULL_ID, `req-null-${RUN_KEY}`, 'X', [
          { definitionId: REQ_TEXT_DEF_ID, value: null },
        ]);
        expectGraphqlRejection(res.body, 400, 'tools.error.customFieldValueRequired');
        const rows = await selectRows(
          db,
          sql`SELECT id FROM fixture_custom_field_parent WHERE id = ${PARENT_REQUIRED_NULL_ID}`,
        );
        expect(rows).toHaveLength(0);
      });

      it('create: a required definition explicitly sent as value: [] is rejected (400), nothing persisted (T-163 fix 6a)', async () => {
        // The value validator treats a non-null EMPTY ARRAY as missing regardless of the
        // definition's own type — exercised here against the catalog's only required definition
        // (TEXT), the same generic check a required MULTISELECT would hit.
        const res = await createParent(
          PARENT_REQUIRED_EMPTY_ARRAY_ID,
          `req-empty-arr-${RUN_KEY}`,
          'X',
          [{ definitionId: REQ_TEXT_DEF_ID, value: [] }],
        );
        expectGraphqlRejection(res.body, 400, 'tools.error.customFieldValueRequired');
        const rows = await selectRows(
          db,
          sql`SELECT id FROM fixture_custom_field_parent WHERE id = ${PARENT_REQUIRED_EMPTY_ARRAY_ID}`,
        );
        expect(rows).toHaveLength(0);
      });

      it('update: clearing the persisted required value is rejected (400), row unchanged', async () => {
        const createRes = await createParent(
          PARENT_CLEARED_REQUIRED_ID,
          `cleared-req-${RUN_KEY}`,
          'X',
          [{ definitionId: REQ_TEXT_DEF_ID, value: 'keep me' }],
        );
        expectNoGraphqlErrors(createRes.body);

        const updateRes = await updateParentById({
          id: PARENT_CLEARED_REQUIRED_ID,
          customFieldValues: [{ definitionId: REQ_TEXT_DEF_ID, value: null }],
        });
        expectGraphqlRejection(updateRes.body, 400, 'tools.error.customFieldValueRequired');

        const rows = await selectRows(
          db,
          sql`SELECT value_text FROM fixture_custom_field_parent_custom_field_value WHERE custom_field_parent_id = ${PARENT_CLEARED_REQUIRED_ID} AND definition_id = ${REQ_TEXT_DEF_ID}`,
        );
        expect(rows).toHaveLength(1);
        expect(rows[0]['value_text']).toBe('keep me');
      });

      it('update: a non-existent id, with customFieldValues satisfying a required definition, is rejected 404 — not 400 (T-163 fix 4)', async () => {
        // The existence check runs before the values are validated, so a missing id is a 404
        // whether or not the payload itself is valid — never the value store's 400.
        const res = await updateParentById({
          id: randomUUID(),
          customFieldValues: [
            { definitionId: REQ_TEXT_DEF_ID, value: 'irrelevant, id does not exist' },
          ],
        });
        expectGraphqlRejection(res.body, 404);
      });

      it('create: an unknown definitionId is rejected (404), nothing persisted', async () => {
        const res = await createParent(PARENT_UNKNOWN_DEF_ID, `unknown-def-${RUN_KEY}`, 'X', [
          { definitionId: REQ_TEXT_DEF_ID, value: 'ok' },
          { definitionId: randomUUID(), value: 'ghost' },
        ]);
        expectGraphqlRejection(res.body, 404, 'tools.error.customFieldDefinitionNotFound');
        const rows = await selectRows(
          db,
          sql`SELECT id FROM fixture_custom_field_parent WHERE id = ${PARENT_UNKNOWN_DEF_ID}`,
        );
        expect(rows).toHaveLength(0);
      });

      it('create: a definition from a group not associated with the entity is rejected (404), nothing persisted', async () => {
        const res = await createParent(PARENT_UNASSOCIATED_DEF_ID, `unassoc-def-${RUN_KEY}`, 'X', [
          { definitionId: REQ_TEXT_DEF_ID, value: 'ok' },
          { definitionId: UNASSOCIATED_DEF_ID, value: 'not for me' },
        ]);
        expectGraphqlRejection(res.body, 404, 'tools.error.customFieldDefinitionNotAssociated');
        const rows = await selectRows(
          db,
          sql`SELECT id FROM fixture_custom_field_parent WHERE id = ${PARENT_UNASSOCIATED_DEF_ID}`,
        );
        expect(rows).toHaveLength(0);
      });

      it('create: a NUMBER value of the wrong type is rejected (400), nothing persisted', async () => {
        const res = await createParent(PARENT_WRONG_TYPE_ID, `wrong-type-${RUN_KEY}`, 'X', [
          { definitionId: REQ_TEXT_DEF_ID, value: 'ok' },
          { definitionId: NUMBER_DEF_ID, value: 'not-a-number' },
        ]);
        expectGraphqlRejection(res.body, 400, 'tools.error.customFieldValueInvalidType');
        const rows = await selectRows(
          db,
          sql`SELECT id FROM fixture_custom_field_parent WHERE id = ${PARENT_WRONG_TYPE_ID}`,
        );
        expect(rows).toHaveLength(0);
      });

      it('create: a TEXT definition receiving an object is rejected (400), nothing persisted (T-163 fix 6d)', async () => {
        const res = await createParent(PARENT_TEXT_OBJECT_ID, `text-object-${RUN_KEY}`, 'X', [
          { definitionId: REQ_TEXT_DEF_ID, value: { a: 1 } },
        ]);
        expectGraphqlRejection(res.body, 400, 'tools.error.customFieldValueInvalidType');
        const rows = await selectRows(
          db,
          sql`SELECT id FROM fixture_custom_field_parent WHERE id = ${PARENT_TEXT_OBJECT_ID}`,
        );
        expect(rows).toHaveLength(0);
      });

      it('create: an option id belonging to a DIFFERENT definition is rejected (400), nothing persisted', async () => {
        const res = await createParent(PARENT_FOREIGN_OPTION_ID, `foreign-option-${RUN_KEY}`, 'X', [
          { definitionId: REQ_TEXT_DEF_ID, value: 'ok' },
          // OPTION_A_ID belongs to SELECT_DEF_ID, not MULTI_DEF_ID
          { definitionId: MULTI_DEF_ID, value: [OPTION_A_ID] },
        ]);
        expectGraphqlRejection(res.body, 400, 'tools.error.customFieldValueInvalidOption');
        const rows = await selectRows(
          db,
          sql`SELECT id FROM fixture_custom_field_parent WHERE id = ${PARENT_FOREIGN_OPTION_ID}`,
        );
        expect(rows).toHaveLength(0);
      });

      it('create: a duplicated definitionId in the payload is rejected (400), nothing persisted', async () => {
        const res = await createParent(PARENT_DUPLICATE_DEF_ID, `dup-def-${RUN_KEY}`, 'X', [
          { definitionId: REQ_TEXT_DEF_ID, value: 'ok' },
          { definitionId: NUMBER_DEF_ID, value: 1 },
          { definitionId: NUMBER_DEF_ID, value: 2 },
        ]);
        expectGraphqlRejection(res.body, 400, 'tools.error.customFieldValueDuplicateDefinition');
        const rows = await selectRows(
          db,
          sql`SELECT id FROM fixture_custom_field_parent WHERE id = ${PARENT_DUPLICATE_DEF_ID}`,
        );
        expect(rows).toHaveLength(0);
      });

      it('createBatch: an item carrying non-empty customFieldValues rejects the WHOLE batch (400), nothing persisted', async () => {
        const res = await parentRequest(
          `mutation ($payload: [FixtureCreateCustomFieldParentInput]!) {
            fixtureCreateCustomFieldParents(payload: $payload)
          }`,
          {
            payload: [
              { id: PARENT_BULK_VALID_ID, code: `bulk-valid-${RUN_KEY}`, name: 'X' },
              {
                id: PARENT_BULK_INVALID_ID,
                code: `bulk-invalid-${RUN_KEY}`,
                name: 'X',
                customFieldValues: [{ definitionId: REQ_TEXT_DEF_ID, value: 'nope' }],
              },
            ],
          },
        );
        expectGraphqlRejection(res.body, 400, 'tools.error.customFieldValueBulkNotAllowed');
        const rows = await selectRows(
          db,
          sql`SELECT id FROM fixture_custom_field_parent WHERE id IN (${PARENT_BULK_VALID_ID}, ${PARENT_BULK_INVALID_ID})`,
        );
        expect(rows).toHaveLength(0); // neither batch item was written
      });

      it('createBatch: an item WITHOUT customFieldValues succeeds even though a required definition exists (T-163 fix 6c)', async () => {
        // FixtureCustomFieldParent is i18nStrategy: table — parentRequest already carries
        // Content-Language: en, which the createBatch resolver now forwards as
        // meta: { contentLanguage } (T-163 fix B; previously dropped, unconditionally breaking
        // createBatch for any table-i18n module).
        const res = await parentRequest(
          `mutation ($payload: [FixtureCreateCustomFieldParentInput]!) {
            fixtureCreateCustomFieldParents(payload: $payload)
          }`,
          {
            payload: [
              { id: PARENT_BULK_NO_VALUES_ID, code: `bulk-no-values-${RUN_KEY}`, name: 'X' },
            ],
          },
        );
        expectNoGraphqlErrors(res.body);
        const rows = await selectRows(
          db,
          sql`SELECT id FROM fixture_custom_field_parent WHERE id = ${PARENT_BULK_NO_VALUES_ID}`,
        );
        expect(rows).toHaveLength(1); // written despite REQ_TEXT_DEF_ID being required — createBatch runs no required check
      });
    });

    describe('FixtureCustomFieldChild', () => {
      it('create: missing required value is rejected (400), nothing persisted', async () => {
        const res = await createChild(
          CHILD_MISSING_REQUIRED_ID,
          CHILD_HOST_PARENT_ID,
          `missing-req-${RUN_KEY}`,
          'X',
          [{ definitionId: NUMBER_DEF_ID, value: 1 }],
        );
        expectGraphqlRejection(res.body, 400, 'tools.error.customFieldValueRequired');
        const rows = await selectRows(
          db,
          sql`SELECT id FROM fixture_custom_field_child WHERE id = ${CHILD_MISSING_REQUIRED_ID}`,
        );
        expect(rows).toHaveLength(0);
      });

      it('update: clearing the persisted required value is rejected (400), row unchanged', async () => {
        const createRes = await createChild(
          CHILD_CLEARED_REQUIRED_ID,
          CHILD_HOST_PARENT_ID,
          `cleared-req-${RUN_KEY}`,
          'X',
          [{ definitionId: REQ_TEXT_DEF_ID, value: 'keep me' }],
        );
        expectNoGraphqlErrors(createRes.body);

        const updateRes = await updateChildById({
          id: CHILD_CLEARED_REQUIRED_ID,
          customFieldValues: [{ definitionId: REQ_TEXT_DEF_ID, value: null }],
        });
        expectGraphqlRejection(updateRes.body, 400, 'tools.error.customFieldValueRequired');

        const rows = await selectRows(
          db,
          sql`SELECT value_text FROM fixture_custom_field_child_custom_field_value WHERE custom_field_child_id = ${CHILD_CLEARED_REQUIRED_ID} AND definition_id = ${REQ_TEXT_DEF_ID}`,
        );
        expect(rows).toHaveLength(1);
        expect(rows[0]['value_text']).toBe('keep me');
      });

      it('update: a non-existent id, with customFieldValues satisfying a required definition, is rejected 404 — not 400 (T-163 fix 4)', async () => {
        const res = await updateChildById({
          id: randomUUID(),
          customFieldValues: [
            { definitionId: REQ_TEXT_DEF_ID, value: 'irrelevant, id does not exist' },
          ],
        });
        expectGraphqlRejection(res.body, 404);
      });

      it('create: an unknown definitionId is rejected (404), nothing persisted', async () => {
        const res = await createChild(
          CHILD_UNKNOWN_DEF_ID,
          CHILD_HOST_PARENT_ID,
          `unknown-def-${RUN_KEY}`,
          'X',
          [
            { definitionId: REQ_TEXT_DEF_ID, value: 'ok' },
            { definitionId: randomUUID(), value: 'ghost' },
          ],
        );
        expectGraphqlRejection(res.body, 404, 'tools.error.customFieldDefinitionNotFound');
        const rows = await selectRows(
          db,
          sql`SELECT id FROM fixture_custom_field_child WHERE id = ${CHILD_UNKNOWN_DEF_ID}`,
        );
        expect(rows).toHaveLength(0);
      });

      it('create: a definition from a group not associated with the entity is rejected (404), nothing persisted', async () => {
        const res = await createChild(
          CHILD_UNASSOCIATED_DEF_ID,
          CHILD_HOST_PARENT_ID,
          `unassoc-def-${RUN_KEY}`,
          'X',
          [
            { definitionId: REQ_TEXT_DEF_ID, value: 'ok' },
            { definitionId: UNASSOCIATED_DEF_ID, value: 'not for me' },
          ],
        );
        expectGraphqlRejection(res.body, 404, 'tools.error.customFieldDefinitionNotAssociated');
        const rows = await selectRows(
          db,
          sql`SELECT id FROM fixture_custom_field_child WHERE id = ${CHILD_UNASSOCIATED_DEF_ID}`,
        );
        expect(rows).toHaveLength(0);
      });

      it('create: a NUMBER value of the wrong type is rejected (400), nothing persisted', async () => {
        const res = await createChild(
          CHILD_WRONG_TYPE_ID,
          CHILD_HOST_PARENT_ID,
          `wrong-type-${RUN_KEY}`,
          'X',
          [
            { definitionId: REQ_TEXT_DEF_ID, value: 'ok' },
            { definitionId: NUMBER_DEF_ID, value: 'not-a-number' },
          ],
        );
        expectGraphqlRejection(res.body, 400, 'tools.error.customFieldValueInvalidType');
        const rows = await selectRows(
          db,
          sql`SELECT id FROM fixture_custom_field_child WHERE id = ${CHILD_WRONG_TYPE_ID}`,
        );
        expect(rows).toHaveLength(0);
      });

      it('create: an option id belonging to a DIFFERENT definition is rejected (400), nothing persisted', async () => {
        const res = await createChild(
          CHILD_FOREIGN_OPTION_ID,
          CHILD_HOST_PARENT_ID,
          `foreign-option-${RUN_KEY}`,
          'X',
          [
            { definitionId: REQ_TEXT_DEF_ID, value: 'ok' },
            { definitionId: MULTI_DEF_ID, value: [OPTION_A_ID] },
          ],
        );
        expectGraphqlRejection(res.body, 400, 'tools.error.customFieldValueInvalidOption');
        const rows = await selectRows(
          db,
          sql`SELECT id FROM fixture_custom_field_child WHERE id = ${CHILD_FOREIGN_OPTION_ID}`,
        );
        expect(rows).toHaveLength(0);
      });

      it('create: a duplicated definitionId in the payload is rejected (400), nothing persisted', async () => {
        const res = await createChild(
          CHILD_DUPLICATE_DEF_ID,
          CHILD_HOST_PARENT_ID,
          `dup-def-${RUN_KEY}`,
          'X',
          [
            { definitionId: REQ_TEXT_DEF_ID, value: 'ok' },
            { definitionId: NUMBER_DEF_ID, value: 1 },
            { definitionId: NUMBER_DEF_ID, value: 2 },
          ],
        );
        expectGraphqlRejection(res.body, 400, 'tools.error.customFieldValueDuplicateDefinition');
        const rows = await selectRows(
          db,
          sql`SELECT id FROM fixture_custom_field_child WHERE id = ${CHILD_DUPLICATE_DEF_ID}`,
        );
        expect(rows).toHaveLength(0);
      });

      it('createBatch: an item carrying non-empty customFieldValues rejects the WHOLE batch (400), nothing persisted', async () => {
        const res = await childRequest(
          `mutation ($payload: [FixtureCreateCustomFieldChildInput]!) {
            fixtureCreateCustomFieldChildren(payload: $payload)
          }`,
          {
            payload: [
              {
                id: CHILD_BULK_VALID_ID,
                parentId: CHILD_HOST_PARENT_ID,
                code: `bulk-valid-${RUN_KEY}`,
                name: 'X',
              },
              {
                id: CHILD_BULK_INVALID_ID,
                parentId: CHILD_HOST_PARENT_ID,
                code: `bulk-invalid-${RUN_KEY}`,
                name: 'X',
                customFieldValues: [{ definitionId: REQ_TEXT_DEF_ID, value: 'nope' }],
              },
            ],
          },
        );
        expectGraphqlRejection(res.body, 400, 'tools.error.customFieldValueBulkNotAllowed');
        const rows = await selectRows(
          db,
          sql`SELECT id FROM fixture_custom_field_child WHERE id IN (${CHILD_BULK_VALID_ID}, ${CHILD_BULK_INVALID_ID})`,
        );
        expect(rows).toHaveLength(0);
      });

      it('createBatch: an item WITHOUT customFieldValues succeeds even though a required definition exists (T-163 fix 6c)', async () => {
        const res = await childRequest(
          `mutation ($payload: [FixtureCreateCustomFieldChildInput]!) {
            fixtureCreateCustomFieldChildren(payload: $payload)
          }`,
          {
            payload: [
              {
                id: CHILD_BULK_NO_VALUES_ID,
                parentId: CHILD_HOST_PARENT_ID,
                code: `bulk-no-values-${RUN_KEY}`,
                name: 'X',
              },
            ],
          },
        );
        expectNoGraphqlErrors(res.body);
        const rows = await selectRows(
          db,
          sql`SELECT id FROM fixture_custom_field_child WHERE id = ${CHILD_BULK_NO_VALUES_ID}`,
        );
        expect(rows).toHaveLength(1); // written despite REQ_TEXT_DEF_ID being required — createBatch runs no required check
      });

      it('upsert: non-empty customFieldValues is rejected (400), nothing persisted — design.md D8 (no upsert on the parent)', async () => {
        const res = await childRequest(
          `mutation ($payload: FixtureUpdateCustomFieldChildByIdInput!) {
            fixtureUpsertCustomFieldChild(payload: $payload) { id }
          }`,
          {
            payload: {
              id: CHILD_UPSERT_REJECTED_ID,
              parentId: CHILD_HOST_PARENT_ID,
              code: `upsert-reject-${RUN_KEY}`,
              name: 'X',
              customFieldValues: [{ definitionId: REQ_TEXT_DEF_ID, value: 'nope' }],
            },
          },
        );
        expectGraphqlRejection(res.body, 400, 'tools.error.customFieldValueBulkNotAllowed');
        const rows = await selectRows(
          db,
          sql`SELECT id FROM fixture_custom_field_child WHERE id = ${CHILD_UPSERT_REJECTED_ID}`,
        );
        expect(rows).toHaveLength(0);
      });
    });
  });

  // ════════════════════════════════════════════════════════════════════════════════════════
  // 5.4 — transaction: a rejected custom-field value leaves neither the base row nor (for the
  // table-i18n parent) its companion translation row.
  // ════════════════════════════════════════════════════════════════════════════════════════
  describe('transactional rollback on a rejected custom-field value', () => {
    it('FixtureCustomFieldParent (i18nStrategy: table): neither the base row nor the i18n companion row exists', async () => {
      const res = await createParent(PARENT_TX_ROLLBACK_ID, `tx-rollback-${RUN_KEY}`, 'X', [
        { definitionId: REQ_TEXT_DEF_ID, value: 'valid' },
        { definitionId: randomUUID(), value: 'this one fails' },
      ]);
      expectGraphqlRejection(res.body, 404, 'tools.error.customFieldDefinitionNotFound');

      const baseRows = await selectRows(
        db,
        sql`SELECT id FROM fixture_custom_field_parent WHERE id = ${PARENT_TX_ROLLBACK_ID}`,
      );
      expect(baseRows).toHaveLength(0);

      const i18nRows = await selectRows(
        db,
        sql`SELECT id FROM fixture_custom_field_parent_i18n WHERE custom_field_parent_id = ${PARENT_TX_ROLLBACK_ID}`,
      );
      expect(i18nRows).toHaveLength(0);

      const valueRows = await selectRows(
        db,
        sql`SELECT id FROM fixture_custom_field_parent_custom_field_value WHERE custom_field_parent_id = ${PARENT_TX_ROLLBACK_ID}`,
      );
      expect(valueRows).toHaveLength(0);
    });

    it('FixtureCustomFieldChild: no row is persisted at all', async () => {
      const res = await createChild(
        CHILD_TX_ROLLBACK_ID,
        CHILD_HOST_PARENT_ID,
        `tx-rollback-${RUN_KEY}`,
        'X',
        [
          { definitionId: REQ_TEXT_DEF_ID, value: 'valid' },
          { definitionId: randomUUID(), value: 'this one fails' },
        ],
      );
      expectGraphqlRejection(res.body, 404, 'tools.error.customFieldDefinitionNotFound');

      const baseRows = await selectRows(
        db,
        sql`SELECT id FROM fixture_custom_field_child WHERE id = ${CHILD_TX_ROLLBACK_ID}`,
      );
      expect(baseRows).toHaveLength(0);

      const valueRows = await selectRows(
        db,
        sql`SELECT id FROM fixture_custom_field_child_custom_field_value WHERE custom_field_child_id = ${CHILD_TX_ROLLBACK_ID}`,
      );
      expect(valueRows).toHaveLength(0);
    });

    // T-163 fix 5: the two cases above are rejected by the value store's validation, inside the
    // transaction but before any value write. These two cases use the
    // `FailingParentCustomFieldValueRepository`/`FailingChildCustomFieldValueRepository`
    // overrides (see the class comments near the top of this file) to fail during the value
    // INSERT itself — after validation passed, and after the SAME transaction already wrote the
    // parent base row (and, for the table-i18n parent, its companion translation row).
    it('FixtureCustomFieldParent (i18nStrategy: table): a failure DURING the value write (inside the open transaction) leaves neither the base row nor the i18n companion row', async () => {
      const res = await createParent(
        PARENT_TX_ROLLBACK_INSIDE_TX_ID,
        `tx-rollback-inside-${RUN_KEY}`,
        'X',
        [{ definitionId: REQ_TEXT_DEF_ID, value: 'passes validation, fails on write' }],
      );
      // An uncaught error from inside the transaction is not a generated BadRequestException —
      // no specific statusCode/translation is asserted here, only that the mutation failed.
      expect(res.body.errors).toBeDefined();

      const baseRows = await selectRows(
        db,
        sql`SELECT id FROM fixture_custom_field_parent WHERE id = ${PARENT_TX_ROLLBACK_INSIDE_TX_ID}`,
      );
      expect(baseRows).toHaveLength(0);

      const i18nRows = await selectRows(
        db,
        sql`SELECT id FROM fixture_custom_field_parent_i18n WHERE custom_field_parent_id = ${PARENT_TX_ROLLBACK_INSIDE_TX_ID}`,
      );
      expect(i18nRows).toHaveLength(0);

      const valueRows = await selectRows(
        db,
        sql`SELECT id FROM fixture_custom_field_parent_custom_field_value WHERE custom_field_parent_id = ${PARENT_TX_ROLLBACK_INSIDE_TX_ID}`,
      );
      expect(valueRows).toHaveLength(0);
    });

    it('FixtureCustomFieldChild: a failure DURING the value write (inside the open transaction) leaves no row at all', async () => {
      const res = await createChild(
        CHILD_TX_ROLLBACK_INSIDE_TX_ID,
        CHILD_HOST_PARENT_ID,
        `tx-rollback-inside-${RUN_KEY}`,
        'X',
        [{ definitionId: REQ_TEXT_DEF_ID, value: 'passes validation, fails on write' }],
      );
      expect(res.body.errors).toBeDefined();

      const baseRows = await selectRows(
        db,
        sql`SELECT id FROM fixture_custom_field_child WHERE id = ${CHILD_TX_ROLLBACK_INSIDE_TX_ID}`,
      );
      expect(baseRows).toHaveLength(0);

      const valueRows = await selectRows(
        db,
        sql`SELECT id FROM fixture_custom_field_child_custom_field_value WHERE custom_field_child_id = ${CHILD_TX_ROLLBACK_INSIDE_TX_ID}`,
      );
      expect(valueRows).toHaveLength(0);
    });
  });

  // ════════════════════════════════════════════════════════════════════════════════════════
  // 5.5 — filtering (rows AND count) + boot registration
  // ════════════════════════════════════════════════════════════════════════════════════════
  describe('filtering by a nested customFieldValues predicate returns the right rows and count', () => {
    beforeAll(async () => {
      await createParent(PARENT_FILTER_A_ID, `filter-a-${RUN_KEY}`, 'X', [
        { definitionId: REQ_TEXT_DEF_ID, value: 'Alpha filter text' },
        { definitionId: SELECT_DEF_ID, value: OPTION_A_ID },
      ]).then((res) => expectNoGraphqlErrors(res.body));
      await createParent(PARENT_FILTER_B_ID, `filter-b-${RUN_KEY}`, 'X', [
        { definitionId: REQ_TEXT_DEF_ID, value: 'Beta filter text' },
        { definitionId: SELECT_DEF_ID, value: OPTION_B_ID },
      ]).then((res) => expectNoGraphqlErrors(res.body));
      await createParent(PARENT_FILTER_C_ID, `filter-c-${RUN_KEY}`, 'X', [
        { definitionId: REQ_TEXT_DEF_ID, value: 'Alpha filter text too' },
        { definitionId: SELECT_DEF_ID, value: OPTION_A_ID },
      ]).then((res) => expectNoGraphqlErrors(res.body));

      await createChild(CHILD_FILTER_A_ID, CHILD_HOST_PARENT_ID, `filter-a-${RUN_KEY}`, 'X', [
        { definitionId: REQ_TEXT_DEF_ID, value: 'child alpha' },
        { definitionId: SELECT_DEF_ID, value: OPTION_A_ID },
      ]).then((res) => expectNoGraphqlErrors(res.body));
      await createChild(CHILD_FILTER_B_ID, CHILD_HOST_PARENT_ID, `filter-b-${RUN_KEY}`, 'X', [
        { definitionId: REQ_TEXT_DEF_ID, value: 'child beta' },
        { definitionId: SELECT_DEF_ID, value: OPTION_B_ID },
      ]).then((res) => expectNoGraphqlErrors(res.body));
    });

    it('FixtureCustomFieldParent: nesting definitionId + valueOptionId eq under customFieldValues narrows rows AND count', async () => {
      const scopeIds = [PARENT_FILTER_A_ID, PARENT_FILTER_B_ID, PARENT_FILTER_C_ID];
      const res = await parentRequest(
        `query ($query: QueryStatementInput) {
          fixturePaginateCustomFieldParents(query: $query) { total count rows }
        }`,
        {
          query: {
            where: {
              and: [
                { id: { in: scopeIds } },
                {
                  customFieldValues: {
                    and: [
                      { definitionId: { eq: SELECT_DEF_ID } },
                      { valueOptionId: { eq: OPTION_A_ID } },
                    ],
                  },
                },
              ],
            },
          },
        },
      );
      expectNoGraphqlErrors(res.body);
      const pagination = res.body.data.fixturePaginateCustomFieldParents;
      expect(pagination.count).toBe(2);
      const rowIds = (pagination.rows as { id: string }[]).map((r) => r.id).sort();
      expect(rowIds).toEqual([PARENT_FILTER_A_ID, PARENT_FILTER_C_ID].sort());
    });

    it('FixtureCustomFieldParent: nesting definitionId + valueText iLike under customFieldValues narrows rows AND count', async () => {
      const scopeIds = [PARENT_FILTER_A_ID, PARENT_FILTER_B_ID, PARENT_FILTER_C_ID];
      const res = await parentRequest(
        `query ($query: QueryStatementInput) {
          fixturePaginateCustomFieldParents(query: $query) { total count rows }
        }`,
        {
          query: {
            where: {
              and: [
                { id: { in: scopeIds } },
                {
                  customFieldValues: {
                    and: [
                      { definitionId: { eq: REQ_TEXT_DEF_ID } },
                      { valueText: { iLike: '%Beta%' } },
                    ],
                  },
                },
              ],
            },
          },
        },
      );
      expectNoGraphqlErrors(res.body);
      const pagination = res.body.data.fixturePaginateCustomFieldParents;
      expect(pagination.count).toBe(1);
      expect((pagination.rows as { id: string }[])[0].id).toBe(PARENT_FILTER_B_ID);
    });

    it('FixtureCustomFieldChild: the same filter shape narrows rows AND count', async () => {
      const scopeIds = [CHILD_FILTER_A_ID, CHILD_FILTER_B_ID];
      const res = await childRequest(
        `query ($query: QueryStatementInput) {
          fixturePaginateCustomFieldChildren(query: $query) { total count rows }
        }`,
        {
          query: {
            where: {
              and: [
                { id: { in: scopeIds } },
                {
                  customFieldValues: {
                    and: [
                      { definitionId: { eq: SELECT_DEF_ID } },
                      { valueOptionId: { eq: OPTION_B_ID } },
                    ],
                  },
                },
              ],
            },
          },
        },
      );
      expectNoGraphqlErrors(res.body);
      const pagination = res.body.data.fixturePaginateCustomFieldChildren;
      expect(pagination.count).toBe(1);
      expect((pagination.rows as { id: string }[])[0].id).toBe(CHILD_FILTER_B_ID);
    });

    it('boot registration: both FixtureCustomFieldParent and FixtureCustomFieldChild are active entity types in the tools registry', async () => {
      const rows = await selectRows(
        db,
        sql`SELECT entity_type, is_active, label FROM tools_custom_field_entity WHERE entity_type IN ('FixtureCustomFieldParent', 'FixtureCustomFieldChild')`,
      );
      expect(rows).toHaveLength(2);
      const byType = Object.fromEntries(rows.map((r) => [r['entity_type'], r]));
      expect(byType['FixtureCustomFieldParent']['is_active']).toBe(true);
      expect(byType['FixtureCustomFieldChild']['is_active']).toBe(true);
      expect(byType['FixtureCustomFieldParent']['label']).toBe('Custom Field Parent');
      expect(byType['FixtureCustomFieldChild']['label']).toBe('Custom Field Child');
    });
  });

  // ════════════════════════════════════════════════════════════════════════════════════════
  // 5.3 (continued) — a required definition created AFTER a record blocks its updates until
  // filled. DELIBERATELY LAST: from here on, every FixtureCustomFieldParent/Child create or
  // update in this file must supply LATE_REQUIRED_DEF_ID.
  // ════════════════════════════════════════════════════════════════════════════════════════
  describe('a required definition created after the record blocks its updates until filled', () => {
    beforeAll(async () => {
      // Both rows are created BEFORE the definition becomes required — legal at the time.
      await createParent(PARENT_LATE_ID, `late-required-${RUN_KEY}`, 'X', [
        { definitionId: REQ_TEXT_DEF_ID, value: 'ok' },
      ]).then((res) => expectNoGraphqlErrors(res.body));
      await createChild(CHILD_LATE_ID, CHILD_HOST_PARENT_ID, `late-required-${RUN_KEY}`, 'X', [
        { definitionId: REQ_TEXT_DEF_ID, value: 'ok' },
      ]).then((res) => expectNoGraphqlErrors(res.body));

      // Flip LATE_REQUIRED_DEF_ID to required: true — associated with BOTH entity types via GROUP_ID.
      const res = await toolsRequest(
        `mutation ($payload: ToolsUpdateCustomFieldDefinitionByIdInput!) {
          toolsUpdateCustomFieldDefinitionById(payload: $payload) { id required }
        }`,
        { payload: { id: LATE_REQUIRED_DEF_ID, required: true } },
      );
      expectNoGraphqlErrors(res.body);
      expect(res.body.data.toolsUpdateCustomFieldDefinitionById.required).toBe(true);
    });

    it('FixtureCustomFieldParent: an update with no customFieldValues is rejected (400) — required check runs anyway', async () => {
      const res = await updateParentById({ id: PARENT_LATE_ID, name: 'renamed but still blocked' });
      expectGraphqlRejection(res.body, 400, 'tools.error.customFieldValueRequired');
    });

    it('FixtureCustomFieldParent: the same update succeeds once it includes the new required definition', async () => {
      const res = await updateParentById({
        id: PARENT_LATE_ID,
        customFieldValues: [{ definitionId: LATE_REQUIRED_DEF_ID, value: 'now filled' }],
      });
      expectNoGraphqlErrors(res.body);

      const findRes = await findParentById(PARENT_LATE_ID);
      const values = findRes.body.data.fixtureFindCustomFieldParentById.customFieldValues as {
        definitionId: string;
        valueText: string | null;
      }[];
      const byDef = Object.fromEntries(values.map((v) => [v.definitionId, v]));
      expect(byDef[LATE_REQUIRED_DEF_ID].valueText).toBe('now filled');
    });

    it('FixtureCustomFieldChild: an update with no customFieldValues is rejected (400) — required check runs anyway', async () => {
      const res = await updateChildById({ id: CHILD_LATE_ID, name: 'renamed but still blocked' });
      expectGraphqlRejection(res.body, 400, 'tools.error.customFieldValueRequired');
    });

    it('FixtureCustomFieldChild: the same update succeeds once it includes the new required definition', async () => {
      const res = await updateChildById({
        id: CHILD_LATE_ID,
        customFieldValues: [{ definitionId: LATE_REQUIRED_DEF_ID, value: 'now filled' }],
      });
      expectNoGraphqlErrors(res.body);

      const findRes = await findChildById(CHILD_LATE_ID);
      const values = findRes.body.data.fixtureFindCustomFieldChildById.customFieldValues as {
        definitionId: string;
        valueText: string | null;
      }[];
      const byDef = Object.fromEntries(values.map((v) => [v.definitionId, v]));
      expect(byDef[LATE_REQUIRED_DEF_ID].valueText).toBe('now filled');
    });
  });

  // ════════════════════════════════════════════════════════════════════════════════════════
  // ENCRYPTED custom fields: stored as ciphertext, masked on every read (GraphQL and REST),
  // recovered server-side through the value repository, and rejected as a
  // where/order/aggregation target by the masked-property query guard. DELIBERATELY LAST:
  // LATE_REQUIRED_DEF_ID is already required for both entity types from the previous block, so
  // every create/update below supplies it too, alongside the new required ENCRYPTED definition
  // created in THIS block's own beforeAll — nothing before this point needs to know about it.
  // ════════════════════════════════════════════════════════════════════════════════════════
  describe('encrypted custom fields — ciphertext storage, masked reads, server-side recovery', () => {
    let parentValueRepository: FixtureDrizzleCustomFieldParentCustomFieldValueRepository;
    let childValueRepository: FixtureDrizzleCustomFieldChildCustomFieldValueRepository;

    beforeAll(async () => {
      parentValueRepository = app.get(FixtureDrizzleCustomFieldParentCustomFieldValueRepository);
      childValueRepository = app.get(FixtureDrizzleCustomFieldChildCustomFieldValueRepository);

      const createEncryptedDefinition = async (id: string, key: string, required: boolean) => {
        await toolsRequest(
          `mutation ($payload: ToolsCreateCustomFieldDefinitionInput!) {
            toolsCreateCustomFieldDefinition(payload: $payload) { id }
          }`,
          {
            payload: {
              id,
              key,
              groupId: GROUP_ID,
              type: 'ENCRYPTED',
              required,
              labelI18n: { en: key },
              searchable: false,
              filterable: false,
            },
          },
        ).expect((res) => expectNoGraphqlErrors(res.body));
      };

      await createEncryptedDefinition(ENC_REQ_DEF_ID, `e2eEncReq${RUN_KEY}`, true);
      await createEncryptedDefinition(ENC_OPT_DEF_ID, `e2eEncOpt${RUN_KEY}`, false);
    });

    function requiredValues(extra: { definitionId: string; value: unknown }[]) {
      return [
        { definitionId: REQ_TEXT_DEF_ID, value: 'ok' },
        { definitionId: LATE_REQUIRED_DEF_ID, value: 'ok' },
        ...extra,
      ];
    }

    it('parent: create with a plaintext, read the row through the repository — the stored value is ciphertext that decrypts to the plaintext (AC#4)', async () => {
      const createRes = await createParent(
        PARENT_ENCRYPTED_ID,
        `enc-parent-${RUN_KEY}`,
        'Encrypted Parent',
        requiredValues([{ definitionId: ENC_REQ_DEF_ID, value: 's3cr3t-Pa55' }]),
      );
      expectNoGraphqlErrors(createRes.body);

      const rows = (await parentValueRepository.findByItemId(PARENT_ENCRYPTED_ID)) as {
        definitionId: string;
        valueEncrypted: string | null;
      }[];
      const encryptedRow = rows.find((row) => row.definitionId === ENC_REQ_DEF_ID);
      expect(encryptedRow).toBeDefined();
      expect(encryptedRow!.valueEncrypted).not.toBe('s3cr3t-Pa55');
      expect(Crypt.decryptWithAuroraPrivateKey(encryptedRow!.valueEncrypted!)).toBe('s3cr3t-Pa55');
    });

    it('parent: no read returns the value — find-by-id, get and paginate over GraphQL, and REST, all mask it; id/definitionId still come back', async () => {
      const findRes = await parentRequest(
        `query ($id: ID, $constraint: QueryStatementInput) {
          fixtureFindCustomFieldParentById(id: $id, constraint: $constraint) {
            id
            customFieldValues { id definitionId valueEncrypted }
          }
        }`,
        { id: PARENT_ENCRYPTED_ID, constraint: { relations: { customFieldValues: true } } },
      );
      expectNoGraphqlErrors(findRes.body);
      const findValues = findRes.body.data.fixtureFindCustomFieldParentById.customFieldValues as {
        id: string;
        definitionId: string;
        valueEncrypted: string | null;
      }[];
      const findEncRow = findValues.find((v) => v.definitionId === ENC_REQ_DEF_ID);
      expect(findEncRow).toBeDefined();
      expect(findEncRow!.id).toBeTruthy();
      expect(findEncRow!.valueEncrypted).toBeNull();

      const getRes = await parentRequest(
        `query ($query: QueryStatementInput, $constraint: QueryStatementInput) {
          fixtureGetCustomFieldParents(query: $query, constraint: $constraint) {
            id
            customFieldValues { id definitionId valueEncrypted }
          }
        }`,
        {
          query: { where: { id: { eq: PARENT_ENCRYPTED_ID } } },
          constraint: { relations: { customFieldValues: true } },
        },
      );
      expectNoGraphqlErrors(getRes.body);
      const getValues = getRes.body.data.fixtureGetCustomFieldParents[0].customFieldValues as {
        definitionId: string;
        valueEncrypted: string | null;
      }[];
      expect(getValues.find((v) => v.definitionId === ENC_REQ_DEF_ID)?.valueEncrypted).toBeNull();

      const paginateRes = await parentRequest(
        `query ($query: QueryStatementInput, $constraint: QueryStatementInput) {
          fixturePaginateCustomFieldParents(query: $query, constraint: $constraint) { rows }
        }`,
        {
          query: { where: { id: { eq: PARENT_ENCRYPTED_ID } } },
          constraint: { relations: { customFieldValues: true } },
        },
      );
      expectNoGraphqlErrors(paginateRes.body);
      const paginateRows = paginateRes.body.data.fixturePaginateCustomFieldParents.rows as {
        customFieldValues: { definitionId: string; valueEncrypted?: string | null }[];
      }[];
      const paginateEncRow = paginateRows[0].customFieldValues.find(
        (v) => v.definitionId === ENC_REQ_DEF_ID,
      );
      expect(paginateEncRow).toBeDefined();
      // `Pagination.rows` is a raw JSON scalar (Pagination.rows: [JSON]!), not a typed GraphQL
      // field selection — `@Format` sets the masked value to `undefined`, and JSON serialization
      // OMITS an undefined key entirely rather than coercing it to `null` the way a typed nullable
      // SDL field does. Both "null" and "absent" satisfy the spec (`custom-field-value-generation`
      // AC#2: "valueEncrypted is null or absent"), so this branch checks absence explicitly instead
      // of reusing the strict `.toBeNull()` the typed find-by-id/get assertions above use.
      expect(paginateEncRow!.valueEncrypted ?? null).toBeNull();

      const restFindRes = await request(app.getHttpServer())
        .post(`/fixture/custom-field-parent/find/${PARENT_ENCRYPTED_ID}`)
        .set('Authorization', `Bearer ${token}`)
        .set('Content-Type', 'application/json')
        .set('Content-Language', 'en')
        .send({ constraint: { relations: { customFieldValues: true } } });
      expect(restFindRes.status).toBe(200);
      const restValues = (restFindRes.body.customFieldValues ?? []) as {
        definitionId: string;
        valueEncrypted?: string | null;
      }[];
      const restEncRow = restValues.find((v) => v.definitionId === ENC_REQ_DEF_ID);
      expect(restEncRow).toBeDefined();
      expect(restEncRow!.valueEncrypted ?? null).toBeNull();
    });

    it('the created ENCRYPTED definition reads back with type: ENCRYPTED', async () => {
      const res = await toolsRequest(
        `query ($id: ID) {
          toolsFindCustomFieldDefinitionById(id: $id) { id type }
        }`,
        { id: ENC_REQ_DEF_ID },
      );
      expectNoGraphqlErrors(res.body);
      expect(res.body.data.toolsFindCustomFieldDefinitionById.type).toBe('ENCRYPTED');
    });

    it('a definition update carrying type is rejected — type is fixed at creation, the stored type is unchanged', async () => {
      const res = await toolsRequest(
        `mutation ($payload: ToolsUpdateCustomFieldDefinitionByIdInput!) {
          toolsUpdateCustomFieldDefinitionById(payload: $payload) { id }
        }`,
        { payload: { id: ENC_REQ_DEF_ID, type: 'TEXT' } },
      );
      expect(res.body.errors).toBeDefined();
      expect(res.body.data).toBeUndefined();

      const readRes = await toolsRequest(
        `query ($id: ID) {
          toolsFindCustomFieldDefinitionById(id: $id) { id type }
        }`,
        { id: ENC_REQ_DEF_ID },
      );
      expectNoGraphqlErrors(readRes.body);
      expect(readRes.body.data.toolsFindCustomFieldDefinitionById.type).toBe('ENCRYPTED');
    });

    // The GraphQL test above proves the SDL excludes `type` from the update input — GraphQL's own
    // validation rejects the request before the handler ever runs, so it never exercises the
    // runtime createOnly gate in `@ApplySchema`/sanitizeRecord. REST is the one path where nothing
    // but that gate stands between a client and the field: `@Body() payload` is bound to a DTO
    // with no whitelist/forbidNonWhitelisted validation, so an extra `type` key on the JSON body
    // reaches the handler unstripped.
    it('REST: an update-by-id body carrying type is rejected (400) — the stored type is unchanged', async () => {
      const restRes = await request(app.getHttpServer())
        .put('/tools/custom-field-definition/update')
        .set('Authorization', `Bearer ${token}`)
        .set('Content-Type', 'application/json')
        .set('Content-Language', 'en')
        .send({ id: ENC_REQ_DEF_ID, type: 'TEXT' });
      expect(restRes.status).toBe(400);

      const readRes = await toolsRequest(
        `query ($id: ID) {
          toolsFindCustomFieldDefinitionById(id: $id) { id type }
        }`,
        { id: ENC_REQ_DEF_ID },
      );
      expectNoGraphqlErrors(readRes.body);
      expect(readRes.body.data.toolsFindCustomFieldDefinitionById.type).toBe('ENCRYPTED');
    });

    it('parent: an object value for an ENCRYPTED definition is rejected (400), nothing written', async () => {
      const objectValueId = randomUUID();
      const res = await createParent(
        objectValueId,
        `enc-object-value-${RUN_KEY}`,
        'X',
        requiredValues([{ definitionId: ENC_REQ_DEF_ID, value: { a: 1 } }]),
      );
      expectGraphqlRejection(res.body, 400, 'tools.error.customFieldValueInvalidType');
      const rows = await selectRows(
        db,
        sql`SELECT id FROM fixture_custom_field_parent WHERE id = ${objectValueId}`,
      );
      expect(rows).toHaveLength(0);
    });

    it('parent: REST get and REST paginate both mask valueEncrypted (null or absent)', async () => {
      const restGetRes = await request(app.getHttpServer())
        .post('/fixture/custom-field-parents/get')
        .set('Authorization', `Bearer ${token}`)
        .set('Content-Type', 'application/json')
        .set('Content-Language', 'en')
        .send({
          query: { where: { id: { eq: PARENT_ENCRYPTED_ID } } },
          constraint: { relations: { customFieldValues: true } },
        });
      expect(restGetRes.status).toBe(200);
      const restGetValues = (restGetRes.body[0]?.customFieldValues ?? []) as {
        definitionId: string;
        valueEncrypted?: string | null;
      }[];
      const restGetEncRow = restGetValues.find((v) => v.definitionId === ENC_REQ_DEF_ID);
      expect(restGetEncRow).toBeDefined();
      expect(restGetEncRow!.valueEncrypted ?? null).toBeNull();

      const restPaginateRes = await request(app.getHttpServer())
        .post('/fixture/custom-field-parents/paginate')
        .set('Authorization', `Bearer ${token}`)
        .set('Content-Type', 'application/json')
        .set('Content-Language', 'en')
        .send({
          query: { where: { id: { eq: PARENT_ENCRYPTED_ID } } },
          constraint: { relations: { customFieldValues: true } },
        });
      expect(restPaginateRes.status).toBe(200);
      const restPaginateValues = (restPaginateRes.body.rows?.[0]?.customFieldValues ?? []) as {
        definitionId: string;
        valueEncrypted?: string | null;
      }[];
      const restPaginateEncRow = restPaginateValues.find((v) => v.definitionId === ENC_REQ_DEF_ID);
      expect(restPaginateEncRow).toBeDefined();
      expect(restPaginateEncRow!.valueEncrypted ?? null).toBeNull();
    });

    it('parent: an aggregation field referencing customFieldValues.valueEncrypted is rejected by the masked-property guard', async () => {
      const res = await parentRequest(
        `query ($query: QueryStatementInput) {
          fixturePaginateCustomFieldParents(query: $query) { total count rows }
        }`,
        {
          query: {
            aggregation: {
              fields: [{ fn: 'count', field: 'customFieldValues.valueEncrypted' }],
            },
          },
        },
      );
      expectGraphqlRejection(res.body, 403, 'Errors.MaskedPropertyNotQueryable');
    });

    it('parent: an order field on customFieldValues.valueEncrypted is rejected on get, not only on paginate', async () => {
      const res = await parentRequest(
        `query ($query: QueryStatementInput) {
          fixtureGetCustomFieldParents(query: $query) { id }
        }`,
        { query: { order: [{ field: 'customFieldValues.valueEncrypted', dir: 'asc' }] } },
      );
      expectGraphqlRejection(res.body, 403, 'Errors.MaskedPropertyNotQueryable');
    });

    it('parent: a where predicate nesting valueEncrypted under customFieldValues is rejected by the masked-property guard', async () => {
      const res = await parentRequest(
        `query ($query: QueryStatementInput) {
          fixturePaginateCustomFieldParents(query: $query) { total count rows }
        }`,
        {
          query: {
            where: {
              customFieldValues: {
                and: [
                  { definitionId: { eq: ENC_REQ_DEF_ID } },
                  { valueEncrypted: { eq: 'anything' } },
                ],
              },
            },
          },
        },
      );
      expectGraphqlRejection(res.body, 403, 'Errors.MaskedPropertyNotQueryable');
    });

    it('parent: an order field on customFieldValues.valueEncrypted is rejected by the masked-property guard', async () => {
      const res = await parentRequest(
        `query ($query: QueryStatementInput) {
          fixturePaginateCustomFieldParents(query: $query) { total count rows }
        }`,
        { query: { order: [{ field: 'customFieldValues.valueEncrypted', dir: 'asc' }] } },
      );
      expectGraphqlRejection(res.body, 403, 'Errors.MaskedPropertyNotQueryable');
    });

    it('parent: an update by id with no customFieldValues keeps the required encrypted value byte-identical (BR-TOOLS-CUSTOM-FIELD-006 case 4)', async () => {
      const beforeRows = (await parentValueRepository.findByItemId(PARENT_ENCRYPTED_ID)) as {
        definitionId: string;
        valueEncrypted: string | null;
      }[];
      const before = beforeRows.find((row) => row.definitionId === ENC_REQ_DEF_ID);

      const updateRes = await updateParentById({
        id: PARENT_ENCRYPTED_ID,
        name: 'Encrypted Parent renamed',
      });
      expectNoGraphqlErrors(updateRes.body);

      const afterRows = (await parentValueRepository.findByItemId(PARENT_ENCRYPTED_ID)) as {
        definitionId: string;
        valueEncrypted: string | null;
      }[];
      const after = afterRows.find((row) => row.definitionId === ENC_REQ_DEF_ID);
      expect(after!.valueEncrypted).toBe(before!.valueEncrypted);
    });

    it('parent: an update by id with a new plaintext decrypts to the new value, not the old ciphertext', async () => {
      const updateRes = await updateParentById({
        id: PARENT_ENCRYPTED_ID,
        customFieldValues: [{ definitionId: ENC_REQ_DEF_ID, value: 'r0tated-Secret' }],
      });
      expectNoGraphqlErrors(updateRes.body);

      const rows = (await parentValueRepository.findByItemId(PARENT_ENCRYPTED_ID)) as {
        definitionId: string;
        valueEncrypted: string | null;
      }[];
      const encryptedRow = rows.find((row) => row.definitionId === ENC_REQ_DEF_ID);
      expect(Crypt.decryptWithAuroraPrivateKey(encryptedRow!.valueEncrypted!)).toBe(
        'r0tated-Secret',
      );
    });

    it('parent: a non-string encrypted value is rejected (400), nothing written', async () => {
      const res = await createParent(
        PARENT_ENCRYPTED_WRONG_TYPE_ID,
        `enc-wrong-type-${RUN_KEY}`,
        'X',
        requiredValues([{ definitionId: ENC_REQ_DEF_ID, value: 12345 }]),
      );
      expectGraphqlRejection(res.body, 400, 'tools.error.customFieldValueInvalidType');
      const rows = await selectRows(
        db,
        sql`SELECT id FROM fixture_custom_field_parent WHERE id = ${PARENT_ENCRYPTED_WRONG_TYPE_ID}`,
      );
      expect(rows).toHaveLength(0);
    });

    it('child: create with a plaintext, read through the repository, decrypts to it; the value is masked on find-by-id', async () => {
      const createRes = await createChild(
        CHILD_ENCRYPTED_ID,
        CHILD_HOST_PARENT_ID,
        `enc-child-${RUN_KEY}`,
        'Encrypted Child',
        requiredValues([{ definitionId: ENC_REQ_DEF_ID, value: 'child-s3cr3t' }]),
      );
      expectNoGraphqlErrors(createRes.body);

      const rows = (await childValueRepository.findByItemId(CHILD_ENCRYPTED_ID)) as {
        definitionId: string;
        valueEncrypted: string | null;
      }[];
      const encryptedRow = rows.find((row) => row.definitionId === ENC_REQ_DEF_ID);
      expect(encryptedRow!.valueEncrypted).not.toBe('child-s3cr3t');
      expect(Crypt.decryptWithAuroraPrivateKey(encryptedRow!.valueEncrypted!)).toBe('child-s3cr3t');

      const findRes = await findChildById(CHILD_ENCRYPTED_ID);
      expectNoGraphqlErrors(findRes.body);
      const values = findRes.body.data.fixtureFindCustomFieldChildById.customFieldValues as {
        definitionId: string;
      }[];
      // the generic findChildById query in this file does not select valueEncrypted at all —
      // proves the row (id/definitionId) still arrives even though this fragment never names
      // the masked column.
      expect(values.some((v) => v.definitionId === ENC_REQ_DEF_ID)).toBe(true);
    });

    it('child: GraphQL find-by-id, get and paginate all mask valueEncrypted (null or absent) when the fragment selects it', async () => {
      const findRes = await childRequest(
        `query ($id: ID, $constraint: QueryStatementInput) {
          fixtureFindCustomFieldChildById(id: $id, constraint: $constraint) {
            id
            customFieldValues { id definitionId valueEncrypted }
          }
        }`,
        { id: CHILD_ENCRYPTED_ID, constraint: { relations: { customFieldValues: true } } },
      );
      expectNoGraphqlErrors(findRes.body);
      const findValues = findRes.body.data.fixtureFindCustomFieldChildById.customFieldValues as {
        definitionId: string;
        valueEncrypted: string | null;
      }[];
      const findEncRow = findValues.find((v) => v.definitionId === ENC_REQ_DEF_ID);
      expect(findEncRow).toBeDefined();
      expect(findEncRow!.valueEncrypted).toBeNull();

      const getRes = await childRequest(
        `query ($query: QueryStatementInput, $constraint: QueryStatementInput) {
          fixtureGetCustomFieldChildren(query: $query, constraint: $constraint) {
            id
            customFieldValues { id definitionId valueEncrypted }
          }
        }`,
        {
          query: { where: { id: { eq: CHILD_ENCRYPTED_ID } } },
          constraint: { relations: { customFieldValues: true } },
        },
      );
      expectNoGraphqlErrors(getRes.body);
      const getValues = getRes.body.data.fixtureGetCustomFieldChildren[0].customFieldValues as {
        definitionId: string;
        valueEncrypted: string | null;
      }[];
      expect(getValues.find((v) => v.definitionId === ENC_REQ_DEF_ID)?.valueEncrypted).toBeNull();

      const paginateRes = await childRequest(
        `query ($query: QueryStatementInput, $constraint: QueryStatementInput) {
          fixturePaginateCustomFieldChildren(query: $query, constraint: $constraint) { rows }
        }`,
        {
          query: { where: { id: { eq: CHILD_ENCRYPTED_ID } } },
          constraint: { relations: { customFieldValues: true } },
        },
      );
      expectNoGraphqlErrors(paginateRes.body);
      const paginateRows = paginateRes.body.data.fixturePaginateCustomFieldChildren.rows as {
        customFieldValues: { definitionId: string; valueEncrypted?: string | null }[];
      }[];
      const paginateEncRow = paginateRows[0].customFieldValues.find(
        (v) => v.definitionId === ENC_REQ_DEF_ID,
      );
      expect(paginateEncRow).toBeDefined();
      // Pagination.rows is a raw JSON scalar: an undefined masked value is OMITTED by JSON
      // serialization rather than coerced to null, so absence is checked explicitly (matches the
      // parent's own paginate assertion above).
      expect(paginateEncRow!.valueEncrypted ?? null).toBeNull();
    });

    it('child: REST find, get and paginate all mask valueEncrypted (null or absent)', async () => {
      const restFindRes = await request(app.getHttpServer())
        .post(`/fixture/custom-field-child/find/${CHILD_ENCRYPTED_ID}`)
        .set('Authorization', `Bearer ${token}`)
        .set('Content-Type', 'application/json')
        .set('Content-Language', 'en')
        .send({ constraint: { relations: { customFieldValues: true } } });
      expect(restFindRes.status).toBe(200);
      const restFindValues = (restFindRes.body.customFieldValues ?? []) as {
        definitionId: string;
        valueEncrypted?: string | null;
      }[];
      const restFindEncRow = restFindValues.find((v) => v.definitionId === ENC_REQ_DEF_ID);
      expect(restFindEncRow).toBeDefined();
      expect(restFindEncRow!.valueEncrypted ?? null).toBeNull();

      const restGetRes = await request(app.getHttpServer())
        .post('/fixture/custom-field-children/get')
        .set('Authorization', `Bearer ${token}`)
        .set('Content-Type', 'application/json')
        .set('Content-Language', 'en')
        .send({
          query: { where: { id: { eq: CHILD_ENCRYPTED_ID } } },
          constraint: { relations: { customFieldValues: true } },
        });
      expect(restGetRes.status).toBe(200);
      const restGetValues = (restGetRes.body[0]?.customFieldValues ?? []) as {
        definitionId: string;
        valueEncrypted?: string | null;
      }[];
      const restGetEncRow = restGetValues.find((v) => v.definitionId === ENC_REQ_DEF_ID);
      expect(restGetEncRow).toBeDefined();
      expect(restGetEncRow!.valueEncrypted ?? null).toBeNull();

      const restPaginateRes = await request(app.getHttpServer())
        .post('/fixture/custom-field-children/paginate')
        .set('Authorization', `Bearer ${token}`)
        .set('Content-Type', 'application/json')
        .set('Content-Language', 'en')
        .send({
          query: { where: { id: { eq: CHILD_ENCRYPTED_ID } } },
          constraint: { relations: { customFieldValues: true } },
        });
      expect(restPaginateRes.status).toBe(200);
      const restPaginateValues = (restPaginateRes.body.rows?.[0]?.customFieldValues ?? []) as {
        definitionId: string;
        valueEncrypted?: string | null;
      }[];
      const restPaginateEncRow = restPaginateValues.find((v) => v.definitionId === ENC_REQ_DEF_ID);
      expect(restPaginateEncRow).toBeDefined();
      expect(restPaginateEncRow!.valueEncrypted ?? null).toBeNull();
    });

    it('child: a where predicate nesting valueEncrypted under customFieldValues is rejected by the masked-property guard', async () => {
      const res = await childRequest(
        `query ($query: QueryStatementInput) {
          fixturePaginateCustomFieldChildren(query: $query) { total count rows }
        }`,
        {
          query: {
            where: {
              customFieldValues: {
                and: [
                  { definitionId: { eq: ENC_REQ_DEF_ID } },
                  { valueEncrypted: { eq: 'anything' } },
                ],
              },
            },
          },
        },
      );
      expectGraphqlRejection(res.body, 403, 'Errors.MaskedPropertyNotQueryable');
    });

    it('child: an order field on customFieldValues.valueEncrypted is rejected by the masked-property guard', async () => {
      const res = await childRequest(
        `query ($query: QueryStatementInput) {
          fixturePaginateCustomFieldChildren(query: $query) { total count rows }
        }`,
        { query: { order: [{ field: 'customFieldValues.valueEncrypted', dir: 'asc' }] } },
      );
      expectGraphqlRejection(res.body, 403, 'Errors.MaskedPropertyNotQueryable');
    });

    it('child: an aggregation field referencing customFieldValues.valueEncrypted is rejected by the masked-property guard', async () => {
      const res = await childRequest(
        `query ($query: QueryStatementInput) {
          fixturePaginateCustomFieldChildren(query: $query) { total count rows }
        }`,
        {
          query: {
            aggregation: {
              fields: [{ fn: 'count', field: 'customFieldValues.valueEncrypted' }],
            },
          },
        },
      );
      expectGraphqlRejection(res.body, 403, 'Errors.MaskedPropertyNotQueryable');
    });

    describe("child paginate: order and search target the parent's translated name", () => {
      beforeAll(async () => {
        // Zulu FIRST: if the order assertion passed merely because insertion order happens to
        // equal name order, creating the alphabetically-later parent/child first breaks that
        // coincidence — only a real ORDER BY on parent.name would still return Alpha first.
        await createParent(
          PARENT_ORDER_ZULU_ID,
          `order-zulu-${RUN_KEY}`,
          `OrderProbeZulu-${RUN_KEY}`,
          requiredValues([{ definitionId: ENC_REQ_DEF_ID, value: 'order-zulu-parent-secret' }]),
        ).then((res) => expectNoGraphqlErrors(res.body));
        await createParent(
          PARENT_ORDER_ALPHA_ID,
          `order-alpha-${RUN_KEY}`,
          `OrderProbeAlpha-${RUN_KEY}`,
          requiredValues([{ definitionId: ENC_REQ_DEF_ID, value: 'order-alpha-parent-secret' }]),
        ).then((res) => expectNoGraphqlErrors(res.body));

        await createChild(
          CHILD_ORDER_ZULU_ID,
          PARENT_ORDER_ZULU_ID,
          `order-zulu-${RUN_KEY}`,
          'X',
          requiredValues([{ definitionId: ENC_REQ_DEF_ID, value: 'order-zulu-secret' }]),
        ).then((res) => expectNoGraphqlErrors(res.body));
        await createChild(
          CHILD_ORDER_ALPHA_ID,
          PARENT_ORDER_ALPHA_ID,
          `order-alpha-${RUN_KEY}`,
          'X',
          requiredValues([{ definitionId: ENC_REQ_DEF_ID, value: 'order-alpha-secret' }]),
        ).then((res) => expectNoGraphqlErrors(res.body));
      });

      // Matches the shape use-paginated-data-table.ts's buildFetchInput() actually sends:
      // query = { where, order, offset, limit, relations }, constraint = { where, relations } —
      // the SAME where and relations go on both, because the constraint side is what drives the
      // reported `total` (a separate count query), not just `rows`.
      function paginateChildrenAsTheListWould(where: unknown, order?: unknown) {
        const relations = { parent: true, customFieldValues: true };
        return request(app.getHttpServer())
          .post('/graphql')
          .set('Authorization', `Bearer ${token}`)
          .set('Content-Type', 'application/json')
          .set('Content-Language', 'en')
          .send({
            query: `query ($query: QueryStatementInput, $constraint: QueryStatementInput) {
              fixturePaginateCustomFieldChildren(query: $query, constraint: $constraint) { total count rows }
            }`,
            variables: {
              query: { where, order, offset: 0, limit: 10, relations },
              constraint: { where, relations },
            },
          });
      }

      it("orders by the parent's translated name, ascending and descending", async () => {
        const where = { id: { in: [CHILD_ORDER_ALPHA_ID, CHILD_ORDER_ZULU_ID] } };

        const ascRes = await paginateChildrenAsTheListWould(where, [
          { field: 'parent.name', dir: 'asc' },
        ]);
        expectNoGraphqlErrors(ascRes.body);
        const ascPagination = ascRes.body.data.fixturePaginateCustomFieldChildren;
        expect(ascPagination.total).toBe(2);
        expect((ascPagination.rows as { id: string }[]).map((row) => row.id)).toEqual([
          CHILD_ORDER_ALPHA_ID,
          CHILD_ORDER_ZULU_ID,
        ]);

        const descRes = await paginateChildrenAsTheListWould(where, [
          { field: 'parent.name', dir: 'desc' },
        ]);
        expectNoGraphqlErrors(descRes.body);
        const descPagination = descRes.body.data.fixturePaginateCustomFieldChildren;
        expect(descPagination.total).toBe(2);
        expect((descPagination.rows as { id: string }[]).map((row) => row.id)).toEqual([
          CHILD_ORDER_ZULU_ID,
          CHILD_ORDER_ALPHA_ID,
        ]);
      });

      it('a where search on parent.name returns only the matching children', async () => {
        const where = {
          and: [
            { id: { in: [CHILD_ORDER_ALPHA_ID, CHILD_ORDER_ZULU_ID] } },
            { parent: { name: { iLike: `%OrderProbeAlpha-${RUN_KEY}%` } } },
          ],
        };

        const res = await paginateChildrenAsTheListWould(where);
        expectNoGraphqlErrors(res.body);
        const pagination = res.body.data.fixturePaginateCustomFieldChildren;
        expect(pagination.total).toBe(1);
        expect((pagination.rows as { id: string }[]).map((row) => row.id)).toEqual([
          CHILD_ORDER_ALPHA_ID,
        ]);
      });
    });

    describe('parent paginate: order and search target its own translated name', () => {
      beforeAll(async () => {
        // Zulu FIRST — same reasoning as the child block above: insertion order must NOT equal
        // name order, or the order assertion passes for the wrong reason.
        await createParent(
          PARENT_SELF_ORDER_ZULU_ID,
          `self-order-zulu-${RUN_KEY}`,
          `SelfOrderProbeZulu-${RUN_KEY}`,
          requiredValues([{ definitionId: ENC_REQ_DEF_ID, value: 'self-order-zulu-secret' }]),
        ).then((res) => expectNoGraphqlErrors(res.body));
        await createParent(
          PARENT_SELF_ORDER_ALPHA_ID,
          `self-order-alpha-${RUN_KEY}`,
          `SelfOrderProbeAlpha-${RUN_KEY}`,
          requiredValues([{ definitionId: ENC_REQ_DEF_ID, value: 'self-order-alpha-secret' }]),
        ).then((res) => expectNoGraphqlErrors(res.body));
      });

      // Same request shape as the child block: query = { where, order, offset, limit, relations },
      // constraint = { where, relations }. The parent's own list has no FK relation column, so its
      // relations is just { customFieldValues: true } (custom-field-parent-list.component.ts).
      function paginateParentsAsTheListWould(where: unknown, order?: unknown) {
        const relations = { customFieldValues: true };
        return request(app.getHttpServer())
          .post('/graphql')
          .set('Authorization', `Bearer ${token}`)
          .set('Content-Type', 'application/json')
          .set('Content-Language', 'en')
          .send({
            query: `query ($query: QueryStatementInput, $constraint: QueryStatementInput) {
              fixturePaginateCustomFieldParents(query: $query, constraint: $constraint) { total count rows }
            }`,
            variables: {
              query: { where, order, offset: 0, limit: 10, relations },
              constraint: { where, relations },
            },
          });
      }

      it('orders by its own translated name, ascending and descending', async () => {
        const where = { id: { in: [PARENT_SELF_ORDER_ALPHA_ID, PARENT_SELF_ORDER_ZULU_ID] } };

        const ascRes = await paginateParentsAsTheListWould(where, [{ field: 'name', dir: 'asc' }]);
        expectNoGraphqlErrors(ascRes.body);
        const ascPagination = ascRes.body.data.fixturePaginateCustomFieldParents;
        expect(ascPagination.total).toBe(2);
        expect((ascPagination.rows as { id: string }[]).map((row) => row.id)).toEqual([
          PARENT_SELF_ORDER_ALPHA_ID,
          PARENT_SELF_ORDER_ZULU_ID,
        ]);

        const descRes = await paginateParentsAsTheListWould(where, [
          { field: 'name', dir: 'desc' },
        ]);
        expectNoGraphqlErrors(descRes.body);
        const descPagination = descRes.body.data.fixturePaginateCustomFieldParents;
        expect(descPagination.total).toBe(2);
        expect((descPagination.rows as { id: string }[]).map((row) => row.id)).toEqual([
          PARENT_SELF_ORDER_ZULU_ID,
          PARENT_SELF_ORDER_ALPHA_ID,
        ]);
      });

      it('a where search on name returns only the matching parents', async () => {
        const where = {
          and: [
            { id: { in: [PARENT_SELF_ORDER_ALPHA_ID, PARENT_SELF_ORDER_ZULU_ID] } },
            { name: { iLike: `%SelfOrderProbeAlpha-${RUN_KEY}%` } },
          ],
        };

        const res = await paginateParentsAsTheListWould(where);
        expectNoGraphqlErrors(res.body);
        const pagination = res.body.data.fixturePaginateCustomFieldParents;
        expect(pagination.total).toBe(1);
        expect((pagination.rows as { id: string }[]).map((row) => row.id)).toEqual([
          PARENT_SELF_ORDER_ALPHA_ID,
        ]);
      });
    });
  });

  // ════════════════════════════════════════════════════════════════════════════════════════
  // T-164 — the programmatic key path: another bounded context resolves
  // TOOLS_CUSTOM_FIELD_VALUE_STORE and writes/reads a real item's values by definition key.
  // Runs after the encrypted block, so LATE_REQUIRED_DEF_ID and ENC_REQ_DEF_ID are both required.
  // ════════════════════════════════════════════════════════════════════════════════════════
  describe('programmatic key path — TOOLS_CUSTOM_FIELD_VALUE_STORE', () => {
    const ENTITY_TYPE = 'FixtureCustomFieldChild';
    let valueStore: IToolsCustomFieldValueStore;

    beforeAll(async () => {
      valueStore = app.get<IToolsCustomFieldValueStore>(TOOLS_CUSTOM_FIELD_VALUE_STORE, {
        strict: false,
      });

      await toolsRequest(
        `mutation ($payload: ToolsCreateCustomFieldDefinitionInput!) {
          toolsCreateCustomFieldDefinition(payload: $payload) { id }
        }`,
        {
          payload: {
            id: DATE_DEF_ID,
            key: `e2eDate${RUN_KEY}`,
            groupId: GROUP_ID,
            type: 'DATE',
            required: false,
            labelI18n: { en: `e2eDate${RUN_KEY}` },
            searchable: false,
            filterable: false,
          },
        },
      ).expect((res) => expectNoGraphqlErrors(res.body));

      for (const childId of [CHILD_KEY_PATH_ID, CHILD_KEY_PATH_ROLLBACK_ID]) {
        await createChild(childId, CHILD_HOST_PARENT_ID, `key-path-${childId}`, 'Key path', [
          { definitionId: REQ_TEXT_DEF_ID, value: 'stored-by-form' },
          { definitionId: LATE_REQUIRED_DEF_ID, value: 'ok' },
          { definitionId: ENC_REQ_DEF_ID, value: 'required-secret' },
        ]).expect((res) => expectNoGraphqlErrors(res.body));
      }
    });

    function valueRowsOf(childId: string) {
      return selectRows(
        db,
        sql`SELECT definition_id, value_text, value_number, value_date, value_option_ids, value_encrypted
            FROM fixture_custom_field_child_custom_field_value
            WHERE custom_field_child_id = ${childId}
            ORDER BY definition_id`,
      );
    }

    it('saveByKey then readByKey round-trips NUMBER, DATE and MULTISELECT, keeps unsent keys, and returns ENCRYPTED as ciphertext', async () => {
      await inSystemContext(() =>
        valueStore.saveByKey(ENTITY_TYPE, CHILD_KEY_PATH_ID, {
          [`e2eNumber${RUN_KEY}`]: 12.345,
          [`e2eDate${RUN_KEY}`]: '2026-10-08',
          [`e2eMulti${RUN_KEY}`]: [MULTI_OPTION_A_ID, MULTI_OPTION_B_ID],
          [`e2eEncOpt${RUN_KEY}`]: 'locator-secret',
        }),
      );

      const values = await valueStore.readByKey(ENTITY_TYPE, CHILD_KEY_PATH_ID);

      expect(values[`e2eNumber${RUN_KEY}`]).toBe(12.35);
      expect(values[`e2eDate${RUN_KEY}`]).toBe('2026-10-08');
      expect(values[`e2eMulti${RUN_KEY}`]).toEqual([MULTI_OPTION_A_ID, MULTI_OPTION_B_ID]);
      expect(values[`e2eReqText${RUN_KEY}`]).toBe('stored-by-form');
      const ciphertext = values[`e2eEncOpt${RUN_KEY}`] as string;
      expect(ciphertext).not.toBe('locator-secret');
      expect(Crypt.decryptWithAuroraPrivateKey(ciphertext)).toBe('locator-secret');
    });

    it('rejects an unknown key with a 404 and writes nothing', async () => {
      const before = await valueRowsOf(CHILD_KEY_PATH_ID);

      const error = await valueStore
        .saveByKey(ENTITY_TYPE, CHILD_KEY_PATH_ID, {
          [`e2eNumber${RUN_KEY}`]: 1,
          [`e2eNoSuchKey${RUN_KEY}`]: 'x',
        })
        .catch((caught: unknown) => caught);

      expect(error).toBeInstanceOf(NotFoundException);
      expect((error as NotFoundException).getResponse()).toMatchObject({
        statusCode: 404,
        translation: 'tools.error.customFieldDefinitionKeyNotFound',
      });
      expect(await valueRowsOf(CHILD_KEY_PATH_ID)).toEqual(before);
    });

    it('rejects a wrong-typed value with a 400 and writes nothing', async () => {
      const before = await valueRowsOf(CHILD_KEY_PATH_ID);

      const error = await valueStore
        .saveByKey(ENTITY_TYPE, CHILD_KEY_PATH_ID, {
          [`e2eMulti${RUN_KEY}`]: [MULTI_OPTION_A_ID],
          [`e2eNumber${RUN_KEY}`]: 'not a number',
        })
        .catch((caught: unknown) => caught);

      expect(error).toBeInstanceOf(BadRequestException);
      expect((error as BadRequestException).getResponse()).toMatchObject({
        statusCode: 400,
        translation: 'tools.error.customFieldValueInvalidType',
      });
      expect(await valueRowsOf(CHILD_KEY_PATH_ID)).toEqual(before);
    });

    it('a caller transaction that fails after saveByKey rolls the values back', async () => {
      const before = await valueRowsOf(CHILD_KEY_PATH_ROLLBACK_ID);

      await expect(
        inSystemContext(() =>
          db.transaction(async (tx) => {
            await valueStore.saveByKey(
              ENTITY_TYPE,
              CHILD_KEY_PATH_ROLLBACK_ID,
              { [`e2eNumber${RUN_KEY}`]: 99 },
              { transaction: tx },
            );
            throw new Error('the caller fails after the save');
          }),
        ),
      ).rejects.toThrow('the caller fails after the save');

      expect(await valueRowsOf(CHILD_KEY_PATH_ROLLBACK_ID)).toEqual(before);
    });
  });
});
