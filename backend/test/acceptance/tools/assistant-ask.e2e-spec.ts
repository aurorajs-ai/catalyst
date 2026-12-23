/**
 * E2E — ask flow, usage ledger and conversation store of the assistant (change
 * `add-help-center-assistant`, task 2.10, specs `tools-assistant-ask`, `tools-assistant-usage` and
 * `tools-assistant-conversations`).
 *
 * Boots the real `AppModule` (real database, real GraphQL and REST pipelines, real quota, section
 * reader, turn store and retention). Two providers are replaced: `TOOLS_ASSISTANT_MODEL` by a fake
 * that records every call (no provider, no key, no cost) and `MANUAL_ASSETS_DIR` by a fixture
 * manual whose sections and actions carry permissions.
 *
 * Every key-value the suite changes is snapshotted in `beforeAll` and restored in `afterAll`
 * (other suites share the database); accounts, tokens, usage rows and turns are keyed to ids
 * generated per run and deleted afterwards.
 *
 * Runs against the shared database: it is executed by the owner, not by CI.
 */

import { BOOTSTRAP_OAUTH_CLIENT_ID } from '@api/o-auth/o-auth-bootstrap.seeder.js';
import { ToolsAssistantConversationRetentionService } from '@app/tools/assistant-conversation/shared/services/index.js';
import { MAX_ASSISTANT_PREVIOUS_TURNS } from '@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.js';
import {
  TOOLS_ASSISTANT_MODEL,
  ToolsAssistantModelError,
  type ToolsAssistantModel,
  type ToolsAssistantModelInput,
  type ToolsAssistantModelOutput,
  type ToolsAssistantModelStreamEvent,
} from '@app/tools/assistant-usage/domain/index.js';
import { ToolsKeyValueConfigService } from '@app/tools/key-value/shared/services/index.js';
import { JWT_SIGNER, type IJwtSigner } from '@aurora/modules/authentication/domain/ports/index.js';
import { MANUAL_ASSETS_DIR } from '@aurora/modules/manual/infrastructure/index.js';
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

const ASKER_ID = randomUUID();
const OTHER_ASKER_ID = randomUUID();
const PRIVILEGED_ID = randomUUID();
const ACCESS_ONLY_ID = randomUUID();
const NO_PERMISSION_ID = randomUUID();
const REVIEWER_ID = randomUUID();
const ACCOUNT_IDS = [
  ASKER_ID,
  OTHER_ASKER_ID,
  PRIVILEGED_ID,
  ACCESS_ONLY_ID,
  NO_PERMISSION_ID,
  REVIEWER_ID,
];

const SECTION_OPEN = 'e2e.open.intro';
const SECTION_RESTRICTED = 'e2e.restricted.intro';
const ACTION_OPEN = 'e2e.open.action';
const ACTION_ADMIN = 'e2e.open.admin-action';
const ACTION_RESTRICTED = 'e2e.restricted.action';
const PERMISSION_ADMIN_ACTION = 'e2e.assistant.adminAction';
const PERMISSION_RESTRICTED_SECTION = 'e2e.assistant.restrictedSection';
const LANG = 'es';

const API_KEY_ENV = 'ANTHROPIC_API_KEY';
const PROVIDER_KEY_CANARY = `sk-ant-e2e-canary-${RUN_KEY}`;
const USAGE = { inputTokens: 120, outputTokens: 30 };

const KEYS = [
  'tools.assistant.isEnabled',
  'tools.assistant.monthlyTokenCap',
  'tools.assistant.conversationRetentionDays',
  'tools.assistant.maxQuestionLength',
] as const;

type TransportName = 'graphql' | 'rest';

interface Outcome {
  /** HTTP status for REST; the HTTP-equivalent status of the first GraphQL error, else 200. */
  status: number;
  /** REST body or GraphQL `data`. */
  body: any;
}

class FakeAssistantModel implements ToolsAssistantModel {
  readonly calls: ToolsAssistantModelInput[] = [];
  output: ToolsAssistantModelOutput = {
    answer: 'Open the screen and press New.',
    coverage: 'ANSWERED',
    // Cites a section the principal may not read and one that was never sent.
    citedSectionIds: [SECTION_OPEN, SECTION_RESTRICTED, 'e2e.ghost'],
    // Chooses an action of each kind: allowed, permission-gated, forbidden section, undeclared.
    chosenActions: [
      { actionId: ACTION_OPEN, prefill: [] },
      { actionId: ACTION_ADMIN, prefill: [] },
      { actionId: ACTION_RESTRICTED, prefill: [] },
      { actionId: 'e2e.ghost-action', prefill: [] },
    ],
    formWrites: [],
    focusFields: [],
    usage: USAGE,
    model: 'e2e-fake-model',
    agentVersion: '1.0',
  };
  failure: Error | null = null;

  async ask(input: ToolsAssistantModelInput): Promise<ToolsAssistantModelOutput> {
    this.calls.push(input);
    if (this.failure) throw this.failure;
    return this.output;
  }

  // The typed ask never streams; the voice turn is covered by its own specs.
  async *askStream(
    input: ToolsAssistantModelInput,
  ): AsyncGenerator<ToolsAssistantModelStreamEvent> {
    yield { type: 'complete', output: await this.ask(input) };
  }
}

const fixtureManual = () => {
  const action = (id: string, permission: string | null) => ({
    id,
    route: `/e2e/${id}`,
    kind: 'open',
    label: `Label ${id}`,
    permission,
    prefill: [],
  });
  const section = (
    id: string,
    permission: string | null,
    actions: ReturnType<typeof action>[],
  ) => ({
    id,
    chapterId: id.split('.').slice(0, 2).join('.'),
    route: null,
    permission,
    actions,
    links: [],
    title: `Title ${id}`,
    html: `<p>${id}</p>`,
    text: `Text of ${id}`,
  });

  return {
    index: [
      {
        id: 'e2e.open',
        title: 'E2E open',
        route: null,
        permission: null,
        sectionIds: [SECTION_OPEN],
        tour: null,
      },
      {
        id: 'e2e.restricted',
        title: 'E2E restricted',
        route: null,
        permission: PERMISSION_RESTRICTED_SECTION,
        sectionIds: [SECTION_RESTRICTED],
        tour: null,
      },
    ],
    sections: [
      section(SECTION_OPEN, null, [
        action(ACTION_OPEN, null),
        action(ACTION_ADMIN, PERMISSION_ADMIN_ACTION),
      ]),
      section(SECTION_RESTRICTED, PERMISSION_RESTRICTED_SECTION, [
        action(ACTION_RESTRICTED, PERMISSION_RESTRICTED_SECTION),
      ]),
    ],
  };
};

describe('tools assistant — ask, usage and conversations (e2e, fake model)', () => {
  const fake = new FakeAssistantModel();
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let jwtSigner: IJwtSigner;
  let keyValue: ToolsKeyValueConfigService;
  let retention: ToolsAssistantConversationRetentionService;
  let tmpKeysDir: string;
  let manualDir: string;
  let snapshot: { key: string; value: string | null; is_active: boolean }[] = [];
  let originalApiKey: string | undefined;
  let tokens: Record<string, string> = {};
  /** Every response body of the suite, searched for the provider key at the end. */
  const responses: string[] = [];

  // The REST ask is a POST that Nest answers with 201; GraphQL has no status of its own.
  const askCreatedStatus = (transport: TransportName) => (transport === 'rest' ? 201 : 200);

  const period = () => new Date().toISOString().slice(0, 7);

  const insertAccount = async (id: string, label: string, permissions: string[]) => {
    await db.execute(sql`
      INSERT INTO iam_account (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
      VALUES (
        ${id}, 'USER', ${`e2e-ask-${label}-${RUN_KEY}@test.local`}, ${`e2e-ask-${label}-${RUN_KEY}`},
        true, ${BOOTSTRAP_OAUTH_CLIENT_ID}, ARRAY[]::varchar[], ${JSON.stringify({ all: permissions })}::jsonb,
        ARRAY[]::uuid[], NOW()
      )
    `);
  };

  // Raw write + cache invalidation: `setKeyValue` cannot store a null.
  const setKey = async (key: (typeof KEYS)[number], value: string | null) => {
    await db.execute(
      sql`UPDATE tools_key_value SET value = ${value}, is_active = true WHERE key = ${key}`,
    );
    await keyValue.invalidateCache(key);
  };

  const normalizeGraphqlStatus = (errors: any[]): number => {
    const extensions = errors[0]?.extensions ?? {};
    const raw =
      extensions.originalError?.statusCode ?? extensions.statusCode ?? extensions.code ?? 500;
    if (raw === 'UNAUTHENTICATED') return 401;
    if (raw === 'FORBIDDEN') return 403;
    return Number(raw) || 500;
  };

  const send = async (
    transport: TransportName,
    token: string | null,
    rest: { method: 'get' | 'post' | 'put'; path: string; body?: object },
    gql: { query: string; variables?: Record<string, unknown>; field: string },
  ): Promise<Outcome> => {
    if (transport === 'rest') {
      let req = request(app.getHttpServer())[rest.method](rest.path);
      if (token) req = req.set('Authorization', `Bearer ${token}`);
      const res = await (rest.body ? req.send(rest.body) : req);
      responses.push(JSON.stringify(res.body));
      return { status: res.status, body: res.body };
    }

    let req = request(app.getHttpServer()).post('/graphql').set('Content-Type', 'application/json');
    if (token) req = req.set('Authorization', `Bearer ${token}`);
    const res = await req.send({ query: gql.query, variables: gql.variables });
    responses.push(JSON.stringify(res.body));
    return res.body.errors
      ? { status: normalizeGraphqlStatus(res.body.errors), body: null }
      : { status: 200, body: res.body.data[gql.field] };
  };

  const ask = (
    transport: TransportName,
    token: string | null,
    overrides: Partial<{ question: string; sectionIds: string[]; conversationId: string }> = {},
  ) => {
    const payload = {
      lang: LANG,
      conversationId: randomUUID(),
      question: 'How do I create a record?',
      sectionIds: [SECTION_OPEN, SECTION_RESTRICTED],
      ...overrides,
    };
    return send(
      transport,
      token,
      { method: 'post', path: '/tools/assistant-usage/ask-assistant', body: payload },
      {
        query: `
          mutation ($payload: ToolsAskAssistantInput!) {
            toolsAskAssistantAssistantUsage(payload: $payload) {
              turnId
              answer
              coverage
              citations { sectionId chapterId title }
              actions { actionId label route kind tourId }
            }
          }
        `,
        variables: { payload },
        field: 'toolsAskAssistantAssistantUsage',
      },
    );
  };

  const status = (transport: TransportName, token: string | null) =>
    send(
      transport,
      token,
      { method: 'get', path: '/tools/assistant-usage/get-assistant-status' },
      {
        query: `query { toolsGetAssistantStatusAssistantUsage { isAvailable } }`,
        field: 'toolsGetAssistantStatusAssistantUsage',
      },
    );

  const rate = (transport: TransportName, token: string, id: string, feedback: string) => {
    const payload = {
      id,
      feedback,
      ...(feedback === 'NOT_USEFUL' ? { feedbackReason: 'MISSING_INFO' } : {}),
    };
    return send(
      transport,
      token,
      { method: 'put', path: '/tools/assistant-conversation/rate-assistant-answer', body: payload },
      {
        query: `
          mutation ($payload: ToolsRateAssistantAnswerInput!) {
            toolsRateAssistantAnswerAssistantConversation(payload: $payload)
          }
        `,
        variables: { payload },
        field: 'toolsRateAssistantAnswerAssistantConversation',
      },
    );
  };

  const readConversations = (transport: TransportName, token: string) =>
    send(
      transport,
      token,
      { method: 'post', path: '/tools/assistant-conversations/get', body: {} },
      {
        query: `query { toolsGetAssistantConversations { id } }`,
        field: 'toolsGetAssistantConversations',
      },
    );

  const turnRow = async (id: string) => {
    const { rows } = await db.execute<{
      account_id: string;
      account_username: string | null;
      coverage: string;
      sent_section_ids: string[];
      cited_section_ids: string[];
      offered_action_ids: string[];
      input_tokens: string | number;
      output_tokens: string | number;
      feedback: string | null;
      feedback_reason: string | null;
      agent_version: string | null;
    }>(sql`SELECT * FROM tools_assistant_conversation WHERE id = ${id}`);
    return rows[0];
  };

  const accountUsername = async (accountId: string) => {
    const { rows } = await db.execute<{ username: string }>(
      sql`SELECT username FROM iam_account WHERE id = ${accountId}`,
    );
    return rows[0].username;
  };

  const turnCount = async (accountId: string) => {
    const { rows } = await db.execute<{ total: string | number }>(
      sql`SELECT count(*) AS total FROM tools_assistant_conversation WHERE account_id = ${accountId}`,
    );
    return Number(rows[0].total);
  };

  const usageRow = async (accountId: string) => {
    const { rows } = await db.execute<{
      account_username: string | null;
      input_tokens: string | number;
      output_tokens: string | number;
    }>(
      sql`SELECT account_username, input_tokens, output_tokens FROM tools_assistant_usage WHERE account_id = ${accountId} AND period = ${period()}`,
    );
    return rows[0];
  };

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-assistant-ask-keys-'));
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

    manualDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-assistant-ask-manual-'));
    const manual = fixtureManual();
    writeFileSync(join(manualDir, `manual-index.${LANG}.json`), JSON.stringify(manual.index));
    writeFileSync(join(manualDir, `manual.${LANG}.json`), JSON.stringify(manual.sections));

    const moduleRef: TestingModule = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(TOOLS_ASSISTANT_MODEL)
      .useValue(fake)
      .overrideProvider(MANUAL_ASSETS_DIR)
      .useValue(manualDir)
      .compile();

    app = moduleRef.createNestApplication();
    await app.listen(0, '127.0.0.1');

    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });
    jwtSigner = moduleRef.get(JWT_SIGNER, { strict: false });
    keyValue = moduleRef.get(ToolsKeyValueConfigService, { strict: false });
    retention = moduleRef.get(ToolsAssistantConversationRetentionService, { strict: false });

    const { rows } = await db.execute<{ key: string; value: string | null; is_active: boolean }>(
      sql`SELECT key, value, is_active FROM tools_key_value WHERE key IN (${sql.join(
        KEYS.map((key) => sql`${key}`),
        sql`, `,
      )})`,
    );
    snapshot = rows;
    expect(snapshot).toHaveLength(KEYS.length);

    await setKey('tools.assistant.isEnabled', 'true');
    await setKey('tools.assistant.monthlyTokenCap', null);
    await setKey('tools.assistant.maxQuestionLength', '2000');
    originalApiKey = process.env[API_KEY_ENV];
    process.env[API_KEY_ENV] = PROVIDER_KEY_CANARY;

    await insertAccount(ASKER_ID, 'asker', ['tools.assistant.ask']);
    await insertAccount(OTHER_ASKER_ID, 'other', ['tools.assistant.ask']);
    await insertAccount(PRIVILEGED_ID, 'privileged', [
      'tools.assistant.ask',
      PERMISSION_ADMIN_ACTION,
      PERMISSION_RESTRICTED_SECTION,
    ]);
    await insertAccount(ACCESS_ONLY_ID, 'access', ['tools.assistant.access']);
    await insertAccount(NO_PERMISSION_ID, 'none', []);
    await insertAccount(REVIEWER_ID, 'reviewer', ['tools.assistantConversation.get']);

    tokens = {};
    for (const [name, accountId] of Object.entries({
      asker: ASKER_ID,
      other: OTHER_ASKER_ID,
      privileged: PRIVILEGED_ID,
      access: ACCESS_ONLY_ID,
      none: NO_PERMISSION_ID,
      reviewer: REVIEWER_ID,
    })) {
      tokens[name] = (await createAccessTokenFixture(db, jwtSigner, { accountId })).token;
    }
  }, 60_000);

  afterAll(async () => {
    const failures: string[] = [];
    const attempt = async (step: () => Promise<unknown>) => {
      try {
        await step();
      } catch (error) {
        failures.push(error instanceof Error ? error.message : String(error));
      }
    };

    try {
      if (db) {
        for (const { key, value, is_active } of snapshot) {
          await attempt(async () => {
            await db.execute(
              sql`UPDATE tools_key_value SET value = ${value}, is_active = ${is_active} WHERE key = ${key}`,
            );
            await keyValue.invalidateCache(key);
          });
        }
        await attempt(() =>
          db.execute(
            sql`DELETE FROM tools_assistant_conversation WHERE account_id IN (${sql.join(
              ACCOUNT_IDS.map((id) => sql`${id}`),
              sql`, `,
            )})`,
          ),
        );
        await attempt(() =>
          db.execute(
            sql`DELETE FROM tools_assistant_usage WHERE account_id IN (${sql.join(
              ACCOUNT_IDS.map((id) => sql`${id}`),
              sql`, `,
            )})`,
          ),
        );
        await attempt(() => deleteAccessTokenFixtures(db));
        await attempt(() =>
          db.execute(
            sql`DELETE FROM iam_account WHERE id IN (${sql.join(
              ACCOUNT_IDS.map((id) => sql`${id}`),
              sql`, `,
            )})`,
          ),
        );
      }
    } finally {
      delete process.env.OAUTH_STRATEGY;
      delete process.env.OAUTH_PRIVATE_KEY_PATH;
      delete process.env.OAUTH_PUBLIC_KEY_PATH;
      if (originalApiKey === undefined) delete process.env[API_KEY_ENV];
      else process.env[API_KEY_ENV] = originalApiKey;
      rmSync(tmpKeysDir, { recursive: true, force: true });
      rmSync(manualDir, { recursive: true, force: true });
      await app?.close();
    }
    if (failures.length > 0) {
      throw new Error(`e2e cleanup failed: ${failures.join(' | ')}`);
    }
  }, 30_000);

  describe.each<TransportName>(['graphql', 'rest'])('%s transport', (transport) => {
    describe('access', () => {
      it('refuses a request without a token (401) and never reaches the model', async () => {
        const before = fake.calls.length;

        expect((await ask(transport, null)).status).toBe(401);
        expect((await status(transport, null)).status).toBe(401);
        expect(fake.calls).toHaveLength(before);
      });

      it.each([
        ['tools.assistant.access alone', 'access'],
        ['no permission', 'none'],
      ])('refuses ask and status with %s (403)', async (_label, who) => {
        const before = fake.calls.length;

        expect((await ask(transport, tokens[who])).status).toBe(403);
        expect((await status(transport, tokens[who])).status).toBe(403);
        expect(fake.calls).toHaveLength(before);
      });

      it('reports the switch to an account that may ask', async () => {
        // Only the switch: the voice-mode flags in the same body follow their own keys.
        expect(await status(transport, tokens.asker)).toMatchObject({
          status: 200,
          body: { isAvailable: true },
        });
      });
    });

    describe('answer filtering', () => {
      it('drops the sections and the actions the account may not open, and stores the turn', async () => {
        fake.calls.length = 0;

        const outcome = await ask(transport, tokens.asker);

        expect(outcome.status).toBe(askCreatedStatus(transport));
        expect(fake.calls).toHaveLength(1);
        expect(fake.calls[0].sections.map((section) => section.id)).toEqual([SECTION_OPEN]);
        expect(fake.calls[0].actions.map((action) => action.id)).toEqual([ACTION_OPEN]);

        expect(outcome.body.coverage).toBe('ANSWERED');
        expect(outcome.body.citations.map((c: { sectionId: string }) => c.sectionId)).toEqual([
          SECTION_OPEN,
        ]);
        expect(outcome.body.actions.map((a: { actionId: string }) => a.actionId)).toEqual([
          ACTION_OPEN,
        ]);

        const turn = await turnRow(outcome.body.turnId);
        expect(turn).toMatchObject({
          agent_version: '1.0',
          account_id: ASKER_ID,
          coverage: 'ANSWERED',
          sent_section_ids: [SECTION_OPEN],
          cited_section_ids: [SECTION_OPEN],
          offered_action_ids: [ACTION_OPEN],
        });
        expect(Number(turn.input_tokens)).toBe(USAGE.inputTokens);
        expect(Number(turn.output_tokens)).toBe(USAGE.outputTokens);

        // The label of both lists is the token account's username, copied when the call is written.
        const username = await accountUsername(ASKER_ID);
        expect(turn.account_username).toBe(username);
        expect((await usageRow(ASKER_ID)).account_username).toBe(username);
      });

      it('offers everything to an account that holds the permissions', async () => {
        fake.calls.length = 0;

        const outcome = await ask(transport, tokens.privileged);

        expect(outcome.status).toBe(askCreatedStatus(transport));
        expect(fake.calls[0].sections.map((section) => section.id)).toEqual([
          SECTION_OPEN,
          SECTION_RESTRICTED,
        ]);
        expect(outcome.body.actions.map((a: { actionId: string }) => a.actionId)).toEqual([
          ACTION_OPEN,
          ACTION_ADMIN,
          ACTION_RESTRICTED,
        ]);
        expect(outcome.body.citations.map((c: { sectionId: string }) => c.sectionId)).toEqual([
          SECTION_OPEN,
          SECTION_RESTRICTED,
        ]);
      });
    });

    describe('refusal without a provider call', () => {
      afterEach(async () => {
        await setKey('tools.assistant.isEnabled', 'true');
        await setKey('tools.assistant.monthlyTokenCap', null);
      });

      it('refuses with the switch off: nothing is called, recorded or stored', async () => {
        await setKey('tools.assistant.isEnabled', 'false');
        const calls = fake.calls.length;
        const usageBefore = await usageRow(OTHER_ASKER_ID);

        expect((await ask(transport, tokens.other)).status).toBe(503);
        expect((await status(transport, tokens.other)).body).toMatchObject({ isAvailable: false });

        expect(fake.calls).toHaveLength(calls);
        expect(await usageRow(OTHER_ASKER_ID)).toEqual(usageBefore);
      });

      it('refuses over the global cap: nothing is called, recorded or stored', async () => {
        await setKey('tools.assistant.monthlyTokenCap', '0');
        const calls = fake.calls.length;
        const usageBefore = await usageRow(OTHER_ASKER_ID);

        expect((await ask(transport, tokens.other)).status).toBe(429);

        expect(fake.calls).toHaveLength(calls);
        expect(await usageRow(OTHER_ASKER_ID)).toEqual(usageBefore);
      });
    });

    describe('usage', () => {
      it('adds the tokens of every call to the account of the month', async () => {
        const before = await usageRow(PRIVILEGED_ID);

        expect((await ask(transport, tokens.privileged)).status).toBe(askCreatedStatus(transport));

        const after = await usageRow(PRIVILEGED_ID);
        expect(Number(after.input_tokens) - Number(before.input_tokens)).toBe(USAGE.inputTokens);
        expect(Number(after.output_tokens) - Number(before.output_tokens)).toBe(USAGE.outputTokens);
      });

      it('records the tokens of a call that declined and stores no turn for a call that failed', async () => {
        const before = await usageRow(PRIVILEGED_ID);
        const turnsBefore = await turnCount(PRIVILEGED_ID);
        fake.failure = new ToolsAssistantModelError('unusable answer', USAGE);

        const outcome = await ask(transport, tokens.privileged);
        fake.failure = null;

        expect(outcome.status).toBe(502);
        const after = await usageRow(PRIVILEGED_ID);
        expect(Number(after.input_tokens) - Number(before.input_tokens)).toBe(USAGE.inputTokens);
        expect(await turnCount(PRIVILEGED_ID)).toBe(turnsBefore);
      });
    });

    describe('conversations', () => {
      it.each([
        ['tools.assistant.ask', 'asker'],
        ['tools.assistant.access', 'access'],
        ['no permission', 'none'],
      ])('refuses reading the turns with %s (403)', async (_label, who) => {
        expect((await readConversations(transport, tokens[who])).status).toBe(403);
      });

      it('reads the turns with tools.assistantConversation.get', async () => {
        const outcome = await readConversations(transport, tokens.reviewer);

        expect(outcome.status).toBe(200);
        expect(Array.isArray(outcome.body)).toBe(true);
      });

      it("refuses rating another account's turn and leaves it unrated", async () => {
        const turnId = (await ask(transport, tokens.asker)).body.turnId;

        const refused = await rate(transport, tokens.other, turnId, 'USEFUL');

        expect(refused.status).toBeGreaterThanOrEqual(400);
        expect((await turnRow(turnId)).feedback).toBeNull();
      });

      it('lets the owner rate the turn', async () => {
        const turnId = (await ask(transport, tokens.asker)).body.turnId;

        const accepted = await rate(transport, tokens.asker, turnId, 'NOT_USEFUL');

        expect(accepted.status).toBeLessThan(300);
        expect(await turnRow(turnId)).toMatchObject({
          feedback: 'NOT_USEFUL',
          feedback_reason: 'MISSING_INFO',
        });
      });
    });

    describe('conversation memory', () => {
      const lastPreviousTurns = () => fake.calls.at(-1)!.previousTurns;

      // Guards against a vacuous read: a refused ask would leave the previous call as `at(-1)`.
      const askAndReachModel = async (token: string, conversationId: string, question: string) => {
        const res = await ask(transport, token, { conversationId, question });
        expect(res.status).toBe(askCreatedStatus(transport));
        expect(fake.calls.at(-1)!.question).toBe(question);
      };

      it('sends no previous turns on the first question and the first turn on the second', async () => {
        const conversationId = randomUUID();

        await askAndReachModel(tokens.asker, conversationId, `first-${RUN_KEY}`);
        expect(lastPreviousTurns()).toStrictEqual([]);

        await askAndReachModel(tokens.asker, conversationId, `second-${RUN_KEY}`);
        expect(lastPreviousTurns()).toStrictEqual([
          { question: `first-${RUN_KEY}`, answer: fake.output.answer },
        ]);
      });

      it("sends no previous turns for another account's conversationId", async () => {
        const conversationId = randomUUID();
        await askAndReachModel(tokens.asker, conversationId, `owned-${RUN_KEY}`);

        await askAndReachModel(tokens.other, conversationId, `intruder-${RUN_KEY}`);

        expect(lastPreviousTurns()).toStrictEqual([]);
      });

      it('sends only the last turns, oldest first, when more are stored', async () => {
        const conversationId = randomUUID();
        const total = MAX_ASSISTANT_PREVIOUS_TURNS + 2;
        const question = (n: number) => `turn-${n}-${RUN_KEY}`;

        for (let n = 1; n <= total; n++) {
          await ask(transport, tokens.asker, { conversationId, question: question(n) });
        }
        await askAndReachModel(tokens.asker, conversationId, `last-${RUN_KEY}`);

        expect(lastPreviousTurns().map(({ question }) => question)).toStrictEqual(
          Array.from({ length: MAX_ASSISTANT_PREVIOUS_TURNS }, (_, i) =>
            question(total - MAX_ASSISTANT_PREVIOUS_TURNS + 1 + i),
          ),
        );
      });

      it('leaves out the turns of another conversation of the same account', async () => {
        await askAndReachModel(tokens.asker, randomUUID(), `elsewhere-${RUN_KEY}`);

        await askAndReachModel(tokens.asker, randomUUID(), `fresh-${RUN_KEY}`);

        expect(lastPreviousTurns()).toStrictEqual([]);
      });
    });
  });

  describe('the turn store has no write route', () => {
    const WRITE_MUTATIONS = [
      'toolsCreateAssistantConversation',
      'toolsCreateAssistantConversations',
      'toolsUpdateAssistantConversationById',
      'toolsUpdateAssistantConversations',
      'toolsUpsertAssistantConversation',
      'toolsDeleteAssistantConversationById',
      'toolsDeleteAssistantConversations',
    ];

    it.each(WRITE_MUTATIONS)('GraphQL has no %s mutation', async (name) => {
      const res = await request(app.getHttpServer())
        .post('/graphql')
        .set('Authorization', `Bearer ${tokens.reviewer}`)
        .set('Content-Type', 'application/json')
        .send({ query: `mutation { ${name} }` });

      expect(res.body.errors?.[0]?.message).toMatch(/Cannot query field/);
    });

    it.each([
      ['post', '/tools/assistant-conversation/create'],
      ['post', '/tools/assistant-conversations/create'],
      ['put', '/tools/assistant-conversation/update'],
      ['put', '/tools/assistant-conversations/update'],
      ['put', '/tools/assistant-conversation/upsert'],
      ['delete', `/tools/assistant-conversation/delete/${randomUUID()}`],
      ['delete', '/tools/assistant-conversations/delete'],
    ] as const)('REST has no %s %s route', async (method, path) => {
      await request(app.getHttpServer())
        [method](path)
        .set('Authorization', `Bearer ${tokens.reviewer}`)
        .expect(404);
    });
  });

  describe('retention purge', () => {
    const OLD_TURN_ID = randomUUID();
    const RECENT_TURN_ID = randomUUID();

    const insertTurn = (id: string, ageDays: number) =>
      db.execute(sql`
        INSERT INTO tools_assistant_conversation
          (id, account_id, conversation_id, lang, question, answer, coverage, created_at)
        VALUES (
          ${id}, ${ASKER_ID}, ${randomUUID()}, ${LANG}, 'q', 'a', 'ANSWERED',
          NOW() - make_interval(days => ${ageDays})
        )
      `);

    it('removes the turns older than the retention and keeps the recent ones', async () => {
      // 3000 days: far beyond any real turn of the shared database, so only this suite's old row goes.
      await setKey('tools.assistant.conversationRetentionDays', '3000');
      await insertTurn(OLD_TURN_ID, 4000);
      await insertTurn(RECENT_TURN_ID, 1);

      const deleted = await retention.purge();

      expect(deleted).toBeGreaterThanOrEqual(1);
      expect(await turnRow(OLD_TURN_ID)).toBeUndefined();
      expect(await turnRow(RECENT_TURN_ID)).toBeDefined();
    });

    it('deletes nothing when the key is null', async () => {
      await setKey('tools.assistant.conversationRetentionDays', null);
      await insertTurn(OLD_TURN_ID, 4000);

      expect(await retention.purge()).toBeNull();
      expect(await turnRow(OLD_TURN_ID)).toBeDefined();
    });
  });

  describe('provider key', () => {
    it('is absent from every response of the suite', () => {
      expect(responses.length).toBeGreaterThan(0);
      for (const body of responses) {
        expect(body).not.toContain(PROVIDER_KEY_CANARY);
        expect(body).not.toContain(API_KEY_ENV);
      }
    });
  });
});
