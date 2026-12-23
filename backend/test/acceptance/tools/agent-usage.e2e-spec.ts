/**
 * E2E — the use figures of an agent and its monthly token limit (change `add-agent-manager`,
 * tasks 5.9 and 5.10). Runs of the past are inserted as the runner leaves them.
 */
import {
  ToolsAgentRegistryService,
  ToolsLoadAgentsService,
} from '@app/tools/agent/shared/services/index.js';
import {
  TOOLS_AGENT_RUNNER,
  ToolsAgentRunError,
  type IToolsAgentRunner,
} from '@bridges/tools/agent/index.js';
import { sql } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { agentDefinition, bootAgentApp, deleteAgents, FakeAgentProvider } from './agent.fixture.js';

const RUN_KEY = randomUUID().slice(0, 8);
const ADMIN_ID = randomUUID();
const OTHER_ID = randomUUID();
const INPUT = { subject: 'Broken', body: 'It broke' };

const now = new Date();
const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
const lastMonth = new Date(monthStart.getTime() - 1).toISOString();
const thisMonth = monthStart.toISOString();

interface PastRun {
  at?: string;
  status?: 'PENDING' | 'COMPLETED' | 'FAILED';
  input?: number;
  output?: number;
  duration?: number | null;
  isPinned?: boolean;
  isErased?: boolean;
}

describe('tools agent usage and limit (e2e)', () => {
  const provider = new FakeAgentProvider();
  let context: Awaited<ReturnType<typeof bootAgentApp>>;
  let runner: IToolsAgentRunner;

  const rows = async (query: ReturnType<typeof sql>) =>
    (await context.db.execute<Record<string, any>>(query)).rows;

  const declare = async (name: string, major = 1, code = `e2e-use-${name}-${RUN_KEY}`) => {
    const definition = agentDefinition(code, major);
    context.app.get(ToolsAgentRegistryService, { strict: false }).register(definition);
    await context.app.get(ToolsLoadAgentsService, { strict: false }).onApplicationBootstrap();
    // The boot does not wait for the check of the state.
    await vi.waitFor(async () =>
      expect(
        await rows(sql`SELECT 1 FROM tools_agent_major m JOIN tools_agent a ON a.id = m.agent_id
          WHERE a.code = ${code} AND m.number = ${major} AND m.checked_at IS NOT NULL`),
      ).toHaveLength(1),
    );
    const [ids] = await rows(sql`
      SELECT a.id AS agent_id, m.id AS major_id, v.id AS version_id FROM tools_agent a
      JOIN tools_agent_major m ON m.agent_id = a.id
      JOIN tools_agent_version v ON v.major_id = m.id
      WHERE a.code = ${code} AND m.number = ${major}
    `);

    return {
      definition,
      agentId: ids.agent_id as string,
      majorId: ids.major_id as string,
      versionId: ids.version_id as string,
    };
  };

  const addVersion = async (majorId: string) => {
    const id = randomUUID();
    await context.db.execute(sql`
      INSERT INTO tools_agent_version (id, major_id, minor, status, provider, model, effort,
        max_tokens, system_prompt, message_template, descriptions, created_at, updated_at)
      SELECT ${id}, major_id, 1, 'DRAFT', provider, model, effort,
        max_tokens, system_prompt, message_template, descriptions, NOW(), NOW()
      FROM tools_agent_version WHERE major_id = ${majorId} AND minor = 0
    `);

    return id;
  };

  const insertRuns = async (versionId: string, ...runs: PastRun[]) => {
    for (const run of runs) {
      await context.db.execute(sql`
        INSERT INTO tools_agent_run (id, version_id, status, is_pinned, input_tokens,
          output_tokens, duration_ms, erased_at, created_at)
        VALUES (${randomUUID()}, ${versionId}, ${run.status ?? 'COMPLETED'},
          ${run.isPinned ?? false}, ${run.input ?? 0}, ${run.output ?? 0},
          ${run.duration ?? null}, ${run.isErased ? now.toISOString() : null},
          ${run.at ?? now.toISOString()})
      `);
    }
  };

  const setLimit = (agentId: string, limit: number | null) =>
    context.db.execute(
      sql`UPDATE tools_agent SET monthly_token_limit = ${limit} WHERE id = ${agentId}`,
    );

  const runCount = async (versionId: string) =>
    (await rows(sql`SELECT 1 FROM tools_agent_run WHERE version_id = ${versionId}`)).length;

  const USAGE_QUERY = `query ($id: ID!, $from: GraphQLISODateTime!, $to: GraphQLISODateTime!) {
    toolsGetUsageAgent(id: $id, from: $from, to: $to) {
      versions { versionId version runs failures medianDurationMs p95DurationMs inputTokens outputTokens }
      monthTokens monthlyTokenLimit isLimitReached
    }
  }`;

  const usage = async (
    id: string,
    from = '2000-01-01T00:00:00.000Z',
    to = '2100-01-01T00:00:00.000Z',
    accountId = ADMIN_ID,
  ) => {
    const res = await request(context.app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${context.tokens.get(accountId)}`)
      .send({ query: USAGE_QUERY, variables: { id, from, to } });

    return {
      data: res.body.data?.toolsGetUsageAgent,
      errors: res.body.errors ? JSON.stringify(res.body.errors) : undefined,
    };
  };

  const rest = (path: string) =>
    request(context.app.getHttpServer())
      .get(path)
      .set('Authorization', `Bearer ${context.tokens.get(ADMIN_ID)}`);

  const refusalOf = async (promise: Promise<unknown>): Promise<ToolsAgentRunError> => {
    const error = await promise.then(
      () => null,
      (reason: unknown) => reason,
    );
    expect(error).toBeInstanceOf(ToolsAgentRunError);

    return error as ToolsAgentRunError;
  };

  beforeAll(async () => {
    context = await bootAgentApp([provider], {
      [ADMIN_ID]: ['tools.agent.get', 'tools.agent.update'],
      [OTHER_ID]: ['tools.agentRun.get'],
    });
    runner = context.app.get<IToolsAgentRunner>(TOOLS_AGENT_RUNNER, { strict: false });
  }, 120_000);

  beforeEach(() => provider.reset());

  afterAll(async () => {
    if (!context) return;
    await context.db.execute(sql`DELETE FROM tools_agent_battery_run WHERE major_id IN (
      SELECT m.id FROM tools_agent_major m JOIN tools_agent a ON a.id = m.agent_id
      WHERE a.code LIKE ${`e2e-use-%-${RUN_KEY}`})`);
    await deleteAgents(context.db, `e2e-use-%-${RUN_KEY}`);
    await context.close();
  });

  describe('use figures', () => {
    it('gives one row per version with runs, failures, percentiles and tokens', async () => {
      const agent = await declare('figures');
      const second = await addVersion(agent.majorId);
      await insertRuns(
        agent.versionId,
        { duration: 100, input: 10, output: 1 },
        { duration: 200, input: 20, output: 2, status: 'FAILED' },
        { duration: 300, input: 30, output: 3, isPinned: true },
        { duration: 400, input: 40, output: 4, isErased: true },
        { status: 'PENDING' },
      );
      await insertRuns(second, { status: 'FAILED' });

      const { data, errors } = await usage(agent.agentId);

      expect(errors).toBeUndefined();
      expect(data.versions).toEqual([
        {
          versionId: agent.versionId,
          version: '1.0',
          runs: 5,
          failures: 1,
          medianDurationMs: 250,
          p95DurationMs: 385,
          inputTokens: 100,
          outputTokens: 10,
        },
        {
          versionId: second,
          version: '1.1',
          runs: 1,
          failures: 1,
          medianDurationMs: null,
          p95DurationMs: null,
          inputTokens: 0,
          outputTokens: 0,
        },
      ]);
    });

    it('counts the period from its start up to its end, of this agent alone', async () => {
      const agent = await declare('period');
      const other = await declare('period-other');
      await insertRuns(
        agent.versionId,
        { at: '2026-03-01T00:00:00.000Z', input: 1 },
        { at: '2026-03-31T23:59:59.999Z', input: 2 },
        { at: '2026-04-01T00:00:00.000Z', input: 4 },
        { at: '2026-02-28T23:59:59.999Z', input: 8 },
      );
      await insertRuns(other.versionId, { at: '2026-03-15T00:00:00.000Z', input: 16 });

      const { data } = await usage(
        agent.agentId,
        '2026-03-01T00:00:00.000Z',
        '2026-04-01T00:00:00.000Z',
      );

      expect(data.versions).toEqual([expect.objectContaining({ runs: 2, inputTokens: 3 })]);
    });

    it('adds the consumption of the current month, whatever the period', async () => {
      const agent = await declare('month-figures');
      await insertRuns(
        agent.versionId,
        { at: thisMonth, input: 700, output: 300 },
        { at: lastMonth, input: 5000 },
      );
      await setLimit(agent.agentId, 1000);
      const period = ['2000-01-01T00:00:00.000Z', '2000-02-01T00:00:00.000Z'] as const;

      const reached = await usage(agent.agentId, ...period);
      await setLimit(agent.agentId, 1001);
      const below = await usage(agent.agentId, ...period);
      await setLimit(agent.agentId, null);
      const unlimited = await usage(agent.agentId, ...period);

      expect(reached.data).toEqual({
        versions: [],
        monthTokens: 1000,
        monthlyTokenLimit: 1000,
        isLimitReached: true,
      });
      expect(below.data).toMatchObject({ isLimitReached: false, monthlyTokenLimit: 1001 });
      expect(unlimited.data).toMatchObject({ isLimitReached: false, monthlyTokenLimit: null });
    });

    it('answers over REST too, and refuses a period it cannot read', async () => {
      const agent = await declare('rest');
      await insertRuns(agent.versionId, { input: 7 });
      const path = `/tools/agent/get-usage/${agent.agentId}`;

      const res = await rest(`${path}?from=2000-01-01&to=2100-01-01`).expect(200);
      await rest(`${path}?from=yesterday&to=2100-01-01`).expect(400);
      await rest(`${path}?from=2000-01-01`).expect(400);

      expect(res.body).toMatchObject({ versions: [{ runs: 1, inputTokens: 7 }], monthTokens: 7 });
    });

    it('needs the permission of the agent and an existing agent', async () => {
      const agent = await declare('permission');

      const forbidden = await usage(agent.agentId, undefined, undefined, OTHER_ID);
      const unknown = await usage(randomUUID());

      expect(forbidden.errors).toContain('FORBIDDEN');
      expect(unknown.errors).toContain('404');
    });
  });

  describe('monthly limit', () => {
    it('refuses every call once the month reaches it, without a record', async () => {
      const agent = await declare('reached');
      await insertRuns(agent.versionId, { input: 900, output: 100 });
      await setLimit(agent.agentId, 1000);
      const [before] = await rows(
        sql`SELECT state, updated_at FROM tools_agent_major WHERE id = ${agent.majorId}`,
      );

      const refused = [
        await refusalOf(runner.run(agent.definition, INPUT)),
        await refusalOf(runner.submit(agent.definition, INPUT)),
        await refusalOf(runner.stream(agent.definition, INPUT)[Symbol.asyncIterator]().next()),
        await refusalOf(runner.run(agent.definition, INPUT, { pinnedMinor: 0 })),
      ];

      for (const error of refused) {
        expect(error).toMatchObject({ code: 'MONTHLY_LIMIT_REACHED', isRetryable: false });
      }
      expect(provider.calls).toHaveLength(0);
      expect(await runCount(agent.versionId)).toBe(1);
      const [after] = await rows(
        sql`SELECT state, updated_at FROM tools_agent_major WHERE id = ${agent.majorId}`,
      );
      expect(before.state).toBe('READY');
      expect(after).toEqual(before);
    });

    it('lets a call that starts below it end above it, and a raise lets calls again', async () => {
      const agent = await declare('raised');
      await insertRuns(agent.versionId, { input: 999 });
      await setLimit(agent.agentId, 1000);

      await runner.run(agent.definition, INPUT);
      await refusalOf(runner.run(agent.definition, INPUT));
      await setLimit(agent.agentId, 5000);

      await expect(runner.run(agent.definition, INPUT)).resolves.toBeDefined();
    });

    it('refuses everything at 0 and nothing without a limit', async () => {
      const agent = await declare('zero');

      await setLimit(agent.agentId, 0);
      const refused = await refusalOf(runner.run(agent.definition, INPUT));
      await setLimit(agent.agentId, null);
      await insertRuns(agent.versionId, { input: 2_000_000_000 });

      expect(refused.code).toBe('MONTHLY_LIMIT_REACHED');
      await expect(runner.run(agent.definition, INPUT)).resolves.toBeDefined();
    });

    it.each(['monthlyTokenLimit', 'threshold'])('refuses a negative %s', async (field) => {
      const agent = await declare(`negative-${field.toLowerCase()}`);
      const update = async (value: number) =>
        (
          await request(context.app.getHttpServer())
            .post('/graphql')
            .set('Authorization', `Bearer ${context.tokens.get(ADMIN_ID)}`)
            .send({
              query: `mutation ($payload: ToolsUpdateAgentByIdInput!) {
                toolsUpdateAgentById(payload: $payload) { ${field} }
              }`,
              variables: { payload: { id: agent.agentId, [field]: value } },
            })
        ).body;

      expect((await update(0)).data.toolsUpdateAgentById).toEqual({ [field]: 0 });
      const refused = await update(-1);

      expect(refused.errors[0].extensions.originalError).toMatchObject({
        statusCode: 400,
        translation: 'tools.error.agentSettingsNegative',
      });
    });

    it('adds every version of the agent in this month, erased runs too', async () => {
      const agent = await declare('sum');
      const other = await declare('sum-other');
      const code = agent.definition.code;
      const next = await declare('sum', 2, code);
      const draft = await addVersion(agent.majorId);
      await insertRuns(agent.versionId, { at: thisMonth, output: 250, isErased: true });
      await insertRuns(agent.versionId, { at: lastMonth, input: 9000 });
      await insertRuns(draft, { input: 250, isPinned: true });
      await insertRuns(next.versionId, { input: 250, output: 249, status: 'FAILED' });
      await insertRuns(other.versionId, { input: 9000 });
      await setLimit(agent.agentId, 1000);

      await expect(runner.run(agent.definition, INPUT)).resolves.toBeDefined();
      // That run used 120 tokens: 999 + 120.
      expect((await refusalOf(runner.run(agent.definition, INPUT))).code).toBe(
        'MONTHLY_LIMIT_REACHED',
      );
    });

    it('adds more tokens than an int column holds', async () => {
      const agent = await declare('overflow');
      await insertRuns(agent.versionId, { input: 2_000_000_000, output: 2_000_000_000 });
      await setLimit(agent.agentId, 2_000_000_000);

      const refused = await refusalOf(runner.run(agent.definition, INPUT));
      const { data } = await usage(agent.agentId);

      expect(refused.code).toBe('MONTHLY_LIMIT_REACHED');
      expect(data).toMatchObject({ monthTokens: 4_000_000_000, isLimitReached: true });
    });

    it('collects a deferred answer past the limit, in the month it was submitted', async () => {
      const agent = await declare('deferred');
      await setLimit(agent.agentId, 1000);
      const pending = await runner.submit(agent.definition, INPUT);
      const older = await runner.submit(agent.definition, INPUT);
      await context.db.execute(
        sql`UPDATE tools_agent_run SET created_at = ${lastMonth} WHERE id = ${older.runId}`,
      );
      await insertRuns(agent.versionId, { input: 1000 });
      provider.deferred = { status: 'ANSWERED', answer: provider.answer };

      await runner.collect(agent.definition, pending.reference);
      await runner.collect(agent.definition, older.reference);

      const { data } = await usage(agent.agentId);
      expect(data.monthTokens).toBe(1120);
      // The wait of a deferred run is no duration of the agent.
      expect(data.versions).toEqual([
        expect.objectContaining({ runs: 3, medianDurationMs: null, p95DurationMs: null }),
      ]);
    });

    it('does not count batteries', async () => {
      const agent = await declare('battery');
      const batteryId = randomUUID();
      const caseId = randomUUID();
      await context.db.execute(sql`INSERT INTO tools_agent_battery_run
        (id, major_id, candidate_version_id, active_version_id, repetitions, threshold, status, created_at)
        VALUES (${batteryId}, ${agent.majorId}, ${agent.versionId}, ${agent.versionId}, 1, 0, 'COMPLETED', NOW())`);
      await context.db.execute(sql`INSERT INTO tools_agent_case
        (id, major_id, name, input, expected_values, created_at)
        VALUES (${caseId}, ${agent.majorId}, 'case', '{}', '{}', NOW())`);
      await context.db.execute(sql`INSERT INTO tools_agent_battery_result
        (id, battery_run_id, agent_case_id, version_id, repetition, input_tokens, output_tokens, created_at)
        VALUES (${randomUUID()}, ${batteryId}, ${caseId}, ${agent.versionId}, 1, 5000, 5000, NOW())`);
      await setLimit(agent.agentId, 1000);

      await expect(runner.run(agent.definition, INPUT)).resolves.toBeDefined();
      expect((await usage(agent.agentId)).data).toMatchObject({
        monthTokens: 120,
        versions: [{ runs: 1 }],
      });
    });
  });
});
