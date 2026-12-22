/**
 * E2E — the version lifecycle and the export and import of the agent manager (change
 * `add-agent-manager`, tasks 4.3 to 4.6).
 *
 * Boots the real `AppModule` with a fake agent provider, so no call leaves the machine. Agents are
 * declared per test and written by the real loader; batteries are inserted as their job leaves them.
 */
import { TOOLS_AGENT_PROVIDERS, type ToolsAgentProvider } from '@app/tools/agent/domain/index.js';
import {
  ToolsAgentRegistryService,
  ToolsLoadAgentsService,
} from '@app/tools/agent/shared/services/index.js';
import { JWT_SIGNER, type IJwtSigner } from '@aurora/modules/authentication/domain/ports/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { generateKeyPairSync, randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { BOOTSTRAP_OAUTH_CLIENT_ID } from '../../../src/@api/o-auth/o-auth-bootstrap.seeder.js';
import { AppModule } from '../../../src/app.module.js';
import {
  createAccessTokenFixture,
  deleteAccessTokenFixtures,
} from '../authentication/authentication-access-token.fixture.js';
import { agentDefinition, deleteAgents } from './agent.fixture.js';

const RUN_KEY = randomUUID().slice(0, 8);
const ADMIN_ID = randomUUID();
const EDITOR_ID = randomUUID();

const PERMISSIONS = ['activate', 'editDraft', 'delete', 'export', 'import', 'get'].map(
  (action) => `tools.agentVersion.${action}`,
);

class FakeProvider implements ToolsAgentProvider {
  readonly name = 'fake';
  readonly capabilities = {
    documents: false,
    streaming: false,
    deferred: false,
    effortLevels: ['low', 'high'],
  };
  failure: string | null = null;
  readonly checked: string[] = [];

  isConfigured(): boolean {
    return true;
  }

  async check(version: { model: string }) {
    this.checked.push(version.model);
    return this.failure ? { ok: false, message: this.failure } : { ok: true };
  }

  // Activation and import never call a model.
  generate = vi.fn<ToolsAgentProvider['generate']>();
  stream = vi.fn<ToolsAgentProvider['stream']>();
  submit = vi.fn<ToolsAgentProvider['submit']>();
  collect = vi.fn<ToolsAgentProvider['collect']>();
}

const VERSION_FIELDS = `id minor status provider model effort maxTokens systemPrompt messageTemplate descriptions`;

describe('tools agent versions (e2e)', () => {
  const provider = new FakeProvider();
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let tmpKeysDir: string;
  const tokens = new Map<string, string>();

  const rows = async (query: ReturnType<typeof sql>) =>
    (await db.execute<Record<string, any>>(query)).rows;

  const gql = async (
    query: string,
    variables: Record<string, unknown> = {},
    accountId = ADMIN_ID,
  ) => {
    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${tokens.get(accountId)}`)
      .set('Content-Type', 'application/json')
      .send({ query, variables });

    return {
      data: res.body.data,
      errors: res.body.errors ? JSON.stringify(res.body.errors) : undefined,
    };
  };

  /** Declares a new agent and returns what the loader wrote. */
  const seed = async (name: string) => {
    const code = `e2e-${name}-${RUN_KEY}`;
    const definition = agentDefinition(code);
    app.get(ToolsAgentRegistryService, { strict: false }).register(definition);
    await app.get(ToolsLoadAgentsService, { strict: false }).onApplicationBootstrap();
    const [row] = await rows(sql`
      SELECT m.id AS major_id, v.id AS version_id FROM tools_agent a
      JOIN tools_agent_major m ON m.agent_id = a.id
      JOIN tools_agent_version v ON v.major_id = m.id
      WHERE a.code = ${code}
    `);

    return {
      code,
      definition,
      majorId: row.major_id as string,
      versionId: row.version_id as string,
    };
  };

  const createDraft = async (sourceVersionId: string, id: string = randomUUID()) => {
    const res = await gql(
      `mutation ($payload: ToolsCreateDraftAgentVersionInput!) {
        toolsCreateDraftAgentVersion(payload: $payload) { ${VERSION_FIELDS} }
      }`,
      { payload: { id, sourceVersionId } },
    );
    expect(res.errors).toBeUndefined();

    return res.data.toolsCreateDraftAgentVersion;
  };

  const updateDraft = (payload: Record<string, unknown>) =>
    gql(
      `mutation ($payload: ToolsUpdateDraftAgentVersionInput!) {
        toolsUpdateDraftAgentVersion(payload: $payload)
      }`,
      { payload },
    );

  const activate = (id: string, reason?: string, accountId = ADMIN_ID) =>
    gql(
      `mutation ($payload: ToolsActivateAgentVersionInput!) {
        toolsActivateAgentVersion(payload: $payload)
      }`,
      { payload: { id, reason } },
      accountId,
    );

  const deleteDraft = (id: string) =>
    gql(`mutation ($id: ID!) { toolsDeleteDraftAgentVersion(id: $id) }`, { id });

  const exportVersion = (id: string) =>
    gql(`query ($id: ID!) { toolsExportAgentVersion(id: $id) { fileName content } }`, { id });

  const importVersion = (content: string, id: string = randomUUID()) =>
    gql(
      `mutation ($payload: ToolsImportAgentVersionInput!) {
        toolsImportAgentVersion(payload: $payload) { ${VERSION_FIELDS} }
      }`,
      { payload: { id, content } },
    );

  const statusesOf = async (majorId: string) =>
    (
      await rows(
        sql`SELECT minor, status FROM tools_agent_version WHERE major_id = ${majorId} ORDER BY minor`,
      )
    ).map((row) => `${row.minor}:${row.status}`);

  const activationsOf = (versionId: string) =>
    rows(sql`
      SELECT previous_version_id, account_id, account_username, battery_run_id, reason
      FROM tools_agent_activation WHERE version_id = ${versionId} ORDER BY row_id
    `);

  /** A finished battery with one case per entry: the hits of the candidate and of the active. */
  const insertBattery = async (
    majorId: string,
    candidateId: string,
    activeId: string,
    cases: { candidate: Record<string, boolean> | null; active: Record<string, boolean> }[],
    threshold = 0,
  ) => {
    const batteryId = randomUUID();
    await db.execute(sql`
      INSERT INTO tools_agent_battery_run
        (id, major_id, candidate_version_id, active_version_id, repetitions, threshold, status, created_at)
      VALUES (${batteryId}, ${majorId}, ${candidateId}, ${activeId}, 1, ${threshold}, 'COMPLETED',
        ${new Date().toISOString()})
    `);
    for (const item of cases) {
      const caseId = randomUUID();
      await db.execute(sql`
        INSERT INTO tools_agent_case (id, major_id, name, input, expected_values, created_at)
        VALUES (${caseId}, ${majorId}, 'case', '{}', '{}', NOW())
      `);
      for (const [versionId, hits] of [
        [candidateId, item.candidate],
        [activeId, item.active],
      ] as const) {
        await db.execute(sql`
          INSERT INTO tools_agent_battery_result
            (id, battery_run_id, agent_case_id, version_id, repetition, hits, error, created_at)
          VALUES (${randomUUID()}, ${batteryId}, ${caseId}, ${versionId}, 1,
            ${hits ? JSON.stringify(hits) : null}, ${hits ? null : 'provider failed'}, NOW())
        `);
      }
    }

    return batteryId;
  };

  const insertAccount = async (id: string, permissions: string[]) => {
    await db.execute(sql`
      INSERT INTO iam_account (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
      VALUES (
        ${id}, 'USER', ${`e2e-agent-${id}@test.local`}, ${`e2e-agent-${id}`},
        true, ${BOOTSTRAP_OAUTH_CLIENT_ID}, ARRAY[]::varchar[], ${JSON.stringify({ all: permissions })}::jsonb,
        ARRAY[]::uuid[], NOW()
      )
    `);
    const jwtSigner = app.get<IJwtSigner>(JWT_SIGNER, { strict: false });
    tokens.set(id, (await createAccessTokenFixture(db, jwtSigner, { accountId: id })).token);
  };

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';
    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-agent-keys-'));
    const { privateKey, publicKey } = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      privateKeyEncoding: { type: 'pkcs1', format: 'pem' },
      publicKeyEncoding: { type: 'spki', format: 'pem' },
    });
    process.env.OAUTH_PRIVATE_KEY_PATH = join(tmpKeysDir, 'oauth-private.key');
    process.env.OAUTH_PUBLIC_KEY_PATH = join(tmpKeysDir, 'oauth-public.key');
    writeFileSync(process.env.OAUTH_PRIVATE_KEY_PATH, privateKey);
    writeFileSync(process.env.OAUTH_PUBLIC_KEY_PATH, publicKey);

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(TOOLS_AGENT_PROVIDERS)
      .useValue([provider])
      .compile();
    app = moduleRef.createNestApplication();
    await app.listen(0, '127.0.0.1');
    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });

    await insertAccount(ADMIN_ID, PERMISSIONS);
    await insertAccount(EDITOR_ID, ['tools.agentVersion.editDraft']);
  }, 60_000);

  beforeEach(() => {
    provider.failure = null;
  });

  afterAll(async () => {
    if (db) {
      await deleteAccessTokenFixtures(db);
      await deleteAgents(db, `%-${RUN_KEY}`);
      await db.execute(sql`DELETE FROM iam_account WHERE id IN (${ADMIN_ID}, ${EDITOR_ID})`);
    }
    await app?.close();
    rmSync(tmpKeysDir, { recursive: true, force: true });
  });

  describe('drafts', () => {
    it('creates a draft with the content of its source and the next minor number', async () => {
      const agent = await seed('draft');
      const id = randomUUID();

      const draft = await createDraft(agent.versionId, id);
      const fromDraft = await createDraft(id);

      expect(draft).toMatchObject({
        id,
        minor: 1,
        status: 'DRAFT',
        systemPrompt: agent.definition.content.systemPrompt,
        descriptions: agent.definition.content.descriptions,
      });
      expect(fromDraft).toMatchObject({ minor: 2, status: 'DRAFT' });
    });

    it('gives each of several drafts created at once its own number', async () => {
      const agent = await seed('numbers');

      const drafts = await Promise.all([1, 2, 3, 4].map(() => createDraft(agent.versionId)));

      expect(drafts.map((draft) => draft.minor).sort((a, b) => a - b)).toEqual([1, 2, 3, 4]);
    });

    it('edits the content of a draft', async () => {
      const agent = await seed('edit');
      const draft = await createDraft(agent.versionId);

      const res = await updateDraft({ id: draft.id, model: 'other-model', effort: 'high' });

      expect(res.errors).toBeUndefined();
      const [row] = await rows(sql`SELECT * FROM tools_agent_version WHERE id = ${draft.id}`);
      expect(row).toMatchObject({
        model: 'other-model',
        effort: 'high',
        system_prompt: agent.definition.content.systemPrompt,
      });
    });

    it('refuses to edit an active version and leaves it as it was', async () => {
      const agent = await seed('immutable');

      const res = await updateDraft({ id: agent.versionId, systemPrompt: 'changed' });

      expect(res.errors).toContain('tools.error.agentVersionNotDraft');
      const [row] = await rows(
        sql`SELECT system_prompt FROM tools_agent_version WHERE id = ${agent.versionId}`,
      );
      expect(row.system_prompt).toBe(agent.definition.content.systemPrompt);
    });

    it.each([
      ['a template with an unknown input', { messageTemplate: '{{urgency}}' }, 'urgency'],
      ['a description of an unknown field', { descriptions: { priority: 'x' } }, 'priority'],
      ['a description that is not a text', { descriptions: { category: 3 } }, 'descriptions'],
      ['an effort the provider lacks', { effort: 'extreme' }, 'extreme'],
      ['no tokens', { maxTokens: 0 }, 'maxTokens'],
      ['an empty prompt', { systemPrompt: '' }, 'systemPrompt'],
    ])('refuses %s', async (_name, change, named) => {
      const agent = await seed(`invalid-${randomUUID().slice(0, 4)}`);
      const draft = await createDraft(agent.versionId);

      const res = await updateDraft({ id: draft.id, ...change });

      expect(res.errors).toContain('tools.error.agent');
      expect(res.errors).toContain(named);
      const [row] = await rows(sql`SELECT * FROM tools_agent_version WHERE id = ${draft.id}`);
      expect(row).toMatchObject({ message_template: draft.messageTemplate, max_tokens: 1000 });
    });
  });

  describe('activation', () => {
    it('needs its own permission', async () => {
      const agent = await seed('permission');
      const draft = await createDraft(agent.versionId);

      const res = await activate(draft.id, 'because', EDITOR_ID);

      expect(res.errors).toBeDefined();
      expect(await statusesOf(agent.majorId)).toEqual(['0:ACTIVE', '1:DRAFT']);
    });

    it('demands a reason without a battery, retires the previous one and records it', async () => {
      const agent = await seed('reason');
      const draft = await createDraft(agent.versionId);

      expect((await activate(draft.id)).errors).toContain(
        'tools.error.agentActivationReasonRequired',
      );
      expect((await activate(draft.id, '   ')).errors).toContain(
        'tools.error.agentActivationReasonRequired',
      );
      expect(await statusesOf(agent.majorId)).toEqual(['0:ACTIVE', '1:DRAFT']);

      expect((await activate(draft.id, 'no cases yet')).errors).toBeUndefined();

      expect(await statusesOf(agent.majorId)).toEqual(['0:RETIRED', '1:ACTIVE']);
      expect(await activationsOf(draft.id)).toEqual([
        {
          previous_version_id: agent.versionId,
          account_id: ADMIN_ID,
          account_username: `e2e-agent-${ADMIN_ID}`,
          battery_run_id: null,
          reason: 'no cases yet',
        },
      ]);
    });

    it('rolls back to a retired version through the same operation', async () => {
      const agent = await seed('rollback');
      const draft = await createDraft(agent.versionId);
      await activate(draft.id, 'first');

      expect((await activate(agent.versionId, 'worse in production')).errors).toBeUndefined();

      expect(await statusesOf(agent.majorId)).toEqual(['0:ACTIVE', '1:RETIRED']);
      expect((await activationsOf(agent.versionId)).at(-1)).toMatchObject({
        previous_version_id: draft.id,
        reason: 'worse in production',
      });
    });

    it('refuses to activate the active version again', async () => {
      const agent = await seed('again');

      expect((await activate(agent.versionId, 'x')).errors).toContain(
        'tools.error.agentVersionAlreadyActive',
      );
      expect(await activationsOf(agent.versionId)).toHaveLength(1);
    });

    it('needs no reason after a passed battery and records it', async () => {
      const agent = await seed('passed');
      const draft = await createDraft(agent.versionId);
      const batteryId = await insertBattery(agent.majorId, draft.id, agent.versionId, [
        { candidate: { category: true }, active: { category: true } },
      ]);

      expect((await activate(draft.id)).errors).toBeUndefined();

      expect(await activationsOf(draft.id)).toEqual([
        expect.objectContaining({ battery_run_id: batteryId, reason: null }),
      ]);
    });

    it('names the fields that got worse than the threshold, and accepts a reason', async () => {
      const agent = await seed('worse');
      const draft = await createDraft(agent.versionId);
      const batteryId = await insertBattery(agent.majorId, draft.id, agent.versionId, [
        {
          candidate: { category: false, matches: true },
          active: { category: true, matches: false },
        },
      ]);

      const refused = await activate(draft.id);
      expect(refused.errors).toContain('tools.error.agentActivationRegression');
      expect(refused.errors).toContain('category');
      expect(refused.errors).not.toContain('matches');

      expect((await activate(draft.id, 'accepted')).errors).toBeUndefined();
      expect(await activationsOf(draft.id)).toEqual([
        expect.objectContaining({ battery_run_id: batteryId, reason: 'accepted' }),
      ]);
    });

    it('tolerates a loss within the threshold of the battery', async () => {
      const agent = await seed('threshold');
      const draft = await createDraft(agent.versionId);
      await insertBattery(
        agent.majorId,
        draft.id,
        agent.versionId,
        [{ candidate: { category: false }, active: { category: true } }],
        1,
      );

      expect((await activate(draft.id)).errors).toBeUndefined();
    });

    it('demands a reason after a battery with an error', async () => {
      const agent = await seed('errored');
      const draft = await createDraft(agent.versionId);
      await insertBattery(agent.majorId, draft.id, agent.versionId, [
        { candidate: { category: true }, active: { category: true } },
        { candidate: null, active: { category: true } },
      ]);

      expect((await activate(draft.id)).errors).toContain(
        'tools.error.agentActivationReasonRequired',
      );
    });

    it('ignores a battery that compared with a version that is no longer active', async () => {
      const agent = await seed('stale');
      const first = await createDraft(agent.versionId);
      const second = await createDraft(agent.versionId);
      await insertBattery(agent.majorId, second.id, agent.versionId, [
        { candidate: { category: true }, active: { category: true } },
      ]);
      await activate(first.id, 'first');

      expect((await activate(second.id)).errors).toContain(
        'tools.error.agentActivationReasonRequired',
      );
      await activate(second.id, 'anyway');
      expect(await activationsOf(second.id)).toEqual([
        expect.objectContaining({ battery_run_id: null }),
      ]);
    });

    const PASSED = [{ candidate: { category: true }, active: { category: true } }];

    it('ignores a battery that started before the last content change of the draft', async () => {
      const agent = await seed('edited');
      const draft = await createDraft(agent.versionId);
      await insertBattery(agent.majorId, draft.id, agent.versionId, PASSED);
      await updateDraft({ id: draft.id, systemPrompt: 'Nobody tested this prompt' });

      expect((await activate(draft.id)).errors).toContain(
        'tools.error.agentActivationReasonRequired',
      );
      expect((await activate(draft.id, 'untested')).errors).toBeUndefined();
      expect(await activationsOf(draft.id)).toEqual([
        expect.objectContaining({ battery_run_id: null, reason: 'untested' }),
      ]);
    });

    it('keeps the battery after an update that changes nothing', async () => {
      const agent = await seed('unchanged');
      const draft = await createDraft(agent.versionId);
      const batteryId = await insertBattery(agent.majorId, draft.id, agent.versionId, PASSED);
      const { model, systemPrompt, descriptions } = draft;
      await updateDraft({ id: draft.id, model, systemPrompt, descriptions });

      expect((await activate(draft.id)).errors).toBeUndefined();
      expect(await activationsOf(draft.id)).toEqual([
        expect.objectContaining({ battery_run_id: batteryId }),
      ]);
    });

    it('rolls back without a reason to a retired version tested against the active one', async () => {
      const agent = await seed('tested-rollback');
      const draft = await createDraft(agent.versionId);
      await activate(draft.id, 'first');
      const batteryId = await insertBattery(agent.majorId, agent.versionId, draft.id, PASSED);

      expect((await activate(agent.versionId)).errors).toBeUndefined();
      expect((await activationsOf(agent.versionId)).at(-1)).toMatchObject({
        battery_run_id: batteryId,
      });
    });

    it('refuses a provider without an adapter', async () => {
      const agent = await seed('adapter');
      const draft = await createDraft(agent.versionId);
      expect((await updateDraft({ id: draft.id, provider: 'nobody' })).errors).toBeUndefined();

      const res = await activate(draft.id, 'x');

      expect(res.errors).toContain('tools.error.agentProviderUnavailable');
      expect(res.errors).toContain('nobody');
      expect(await statusesOf(agent.majorId)).toEqual(['0:ACTIVE', '1:DRAFT']);
    });

    it('refuses a version whose check fails and shows the message of the check', async () => {
      const agent = await seed('check');
      const draft = await createDraft(agent.versionId);
      provider.failure = 'FAKE_API_KEY is not configured';

      const res = await activate(draft.id, 'x');

      expect(res.errors).toContain('tools.error.agentProviderCheckFailed');
      expect(res.errors).toContain('FAKE_API_KEY is not configured');
      expect(await statusesOf(agent.majorId)).toEqual(['0:ACTIVE', '1:DRAFT']);
    });

    it('leaves exactly one active version after two activations at the same time', async () => {
      const agent = await seed('concurrent');
      const first = await createDraft(agent.versionId);
      const second = await createDraft(agent.versionId);

      const results = await Promise.all([activate(first.id, 'a'), activate(second.id, 'b')]);

      expect(results.map((result) => result.errors)).toEqual([undefined, undefined]);
      const statuses = await statusesOf(agent.majorId);
      expect(statuses.filter((status) => status.endsWith(':ACTIVE'))).toHaveLength(1);
      expect(await activationsOf(first.id)).toHaveLength(1);
      expect(await activationsOf(second.id)).toHaveLength(1);
    });
  });

  describe('deletion', () => {
    it('deletes a draft with its batteries', async () => {
      const agent = await seed('delete');
      const draft = await createDraft(agent.versionId);
      const batteryId = await insertBattery(agent.majorId, draft.id, agent.versionId, [
        { candidate: { category: true }, active: { category: true } },
      ]);

      expect((await deleteDraft(draft.id)).errors).toBeUndefined();

      expect(await statusesOf(agent.majorId)).toEqual(['0:ACTIVE']);
      expect(
        await rows(
          sql`SELECT id FROM tools_agent_battery_result WHERE battery_run_id = ${batteryId}`,
        ),
      ).toEqual([]);
    });

    it('refuses to delete an active or a retired version', async () => {
      const agent = await seed('keep');
      const draft = await createDraft(agent.versionId);

      expect((await deleteDraft(agent.versionId)).errors).toContain(
        'tools.error.agentVersionNotDraft',
      );
      await activate(draft.id, 'x');
      expect((await deleteDraft(agent.versionId)).errors).toContain(
        'tools.error.agentVersionNotDraft',
      );
      expect(await statusesOf(agent.majorId)).toEqual(['0:RETIRED', '1:ACTIVE']);
    });
  });

  describe('export and import', () => {
    const exported = async (name: string) => {
      const agent = await seed(name);
      const res = await exportVersion(agent.versionId);
      expect(res.errors).toBeUndefined();

      return { ...agent, file: res.data.toolsExportAgentVersion };
    };

    it('imports the exported content, exactly, as a draft with the number of the file', async () => {
      const { code, definition, file, majorId } = await exported('roundtrip');
      expect(file.fileName).toBe(`${code}-1.0.agent`);
      expect(file.content).toContain('version: "1.0"');
      expect(file.content).not.toContain('properties');

      const res = await importVersion(file.content.replace('version: "1.0"', 'version: "1.4"'));

      expect(res.errors).toBeUndefined();
      const { id: _id, ...content } = res.data.toolsImportAgentVersion;
      expect(content).toEqual({ ...definition.content, minor: 4, status: 'DRAFT' });
      expect(await statusesOf(majorId)).toEqual(['0:ACTIVE', '4:DRAFT']);
    });

    it('refuses a version that exists and says to change the number', async () => {
      const { file, majorId } = await exported('exists');

      const res = await importVersion(file.content);

      expect(res.errors).toContain('tools.error.agentVersionExists');
      expect(res.errors).toContain('change the version in the file');
      expect(await statusesOf(majorId)).toEqual(['0:ACTIVE']);
    });

    it.each([
      [
        'an unknown agent',
        (file: string) => file.replace('code: e2e-', 'code: other-'),
        'agentImportUnknownAgent',
      ],
      [
        'an unknown major',
        (file: string) => file.replace('"1.0"', '"7.0"'),
        'agentImportUnknownMajor',
      ],
      [
        'a different shape',
        (file: string) => file.replace(/^shapeHash: .*$/m, `shapeHash: ${'f'.repeat(64)}`),
        'agentImportShapeMismatch',
      ],
      ['an oversized file', (file: string) => file + '#'.repeat(70_000), 'agentImportInvalidFile'],
      [
        'content that update-draft refuses',
        (file: string) => file.replace('"1.0"', '"1.5"').replace('effort: low', 'effort: extreme'),
        'agentContentInvalid',
      ],
    ])('refuses %s', async (_name, change, translation) => {
      const { file, majorId } = await exported(`bad-${randomUUID().slice(0, 4)}`);

      const res = await importVersion(change(file.content));

      expect(res.errors).toContain(`tools.error.${translation}`);
      expect(await statusesOf(majorId)).toEqual(['0:ACTIVE']);
    });
  });

  it('offers the operations over REST', async () => {
    const agent = await seed('rest');
    const authorization = `Bearer ${tokens.get(ADMIN_ID)}`;
    const server = () => request(app.getHttpServer());
    const id = randomUUID();

    await server()
      .post('/tools/agent-version/create-draft')
      .set('Authorization', authorization)
      .send({ id, sourceVersionId: agent.versionId })
      .expect(201);
    await server()
      .put('/tools/agent-version/update-draft')
      .set('Authorization', authorization)
      .send({ id, model: 'rest-model' })
      .expect(200);
    const file = await server()
      .get(`/tools/agent-version/export/${id}`)
      .set('Authorization', authorization)
      .expect(200);
    await server()
      .post('/tools/agent-version/import')
      .set('Authorization', authorization)
      .send({ id: randomUUID(), content: file.body.content.replace('"1.1"', '"1.2"') })
      .expect(201);
    await server()
      .post('/tools/agent-version/activate')
      .set('Authorization', authorization)
      .send({ id, reason: 'rest' })
      .expect(201);
    const imported = await rows(
      sql`SELECT id FROM tools_agent_version WHERE major_id = ${agent.majorId} AND minor = 2`,
    );
    await server()
      .delete(`/tools/agent-version/delete-draft/${imported[0].id}`)
      .set('Authorization', authorization)
      .expect(200);

    expect(await statusesOf(agent.majorId)).toEqual(['0:RETIRED', '1:ACTIVE']);
  });
});
