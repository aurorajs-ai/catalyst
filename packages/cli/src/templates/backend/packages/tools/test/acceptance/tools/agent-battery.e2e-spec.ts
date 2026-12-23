/**
 * E2E — the battery of a candidate version (change `add-agent-manager`, tasks 6.5 and 6.6).
 *
 * Boots the real `AppModule` and a fake agent provider whose answer depends on the model asked, so
 * no call leaves the machine.
 */
import type {
  ToolsAgentProviderAnswer,
  ToolsAgentProviderRequest,
} from '@app/tools/agent/domain/index.js';
import {
  ToolsAgentBatteryService,
  ToolsAgentRegistryService,
  ToolsLoadAgentsService,
} from '@app/tools/agent/shared/services/index.js';
import {
  TOOLS_AGENT_RUNNER,
  ToolsAgentRunError,
  type IToolsAgentRunner,
  type ToolsAgentDefinition,
  type ToolsAgentRegistrationOptions,
} from '@bridges/tools/agent/index.js';
import { Logger, type INestApplication } from '@nestjs/common';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { agentDefinition, bootAgentApp, deleteAgents, FakeAgentProvider } from './agent.fixture.js';

const RUN_KEY = randomUUID().slice(0, 8);
const TESTER_ID = randomUUID();
const OUTSIDER_ID = randomUUID();
const USAGE = { inputTokens: 100, outputTokens: 20 };
const RIGHT = { category: 'BUG', total: 10, echo: 'private-echo' };

type Answer = (
  request: ToolsAgentProviderRequest,
  call: number,
) => Partial<typeof RIGHT> | string | Error;

class ScriptedProvider extends FakeAgentProvider {
  script: Answer = () => ({});

  override reset(): void {
    super.reset();
    this.script = () => ({});
  }

  override async generate(request: ToolsAgentProviderRequest): Promise<ToolsAgentProviderAnswer> {
    this.calls.push(request);
    await this.during?.();
    const call = this.calls.filter(
      (other) => other.model === request.model && other.text === request.text,
    ).length;
    const answer = this.script(request, call);
    if (answer instanceof Error) throw answer;
    return {
      text: typeof answer === 'string' ? answer : JSON.stringify({ ...RIGHT, ...answer }),
      model: request.model,
      usage: USAGE,
    };
  }
}

interface Input {
  subject: string;
  secret?: string;
  file?: { mediaType: string; content: Buffer; reference?: string };
}

describe('tools agent battery (e2e)', () => {
  const provider = new ScriptedProvider();
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let tokens: Map<string, string>;
  let close: () => Promise<void>;
  let runner: IToolsAgentRunner;
  let service: ToolsAgentBatteryService;

  const rows = async (query: ReturnType<typeof sql>) =>
    (await db.execute<Record<string, any>>(query)).rows;

  const prepared: unknown[] = [];
  const read: string[] = [];
  const options: ToolsAgentRegistrationOptions<Input> = {
    prepareInput: async (startingData) => {
      prepared.push(startingData);
      const { subject } = startingData as { subject: string };
      if (subject === 'broken') throw new TypeError('secret-of-the-consumer');
      return { subject, secret: 'prepared-secret' };
    },
    readDocument: async (reference) => {
      read.push(reference);
      return { mediaType: 'application/pdf', content: Buffer.from('pdf'), reference };
    },
  };

  const definitionOf = (name: string): ToolsAgentDefinition<Input, typeof RIGHT> => {
    const { types: _types, ...base } = agentDefinition(`e2e-bat-${name}-${RUN_KEY}`);

    return {
      ...base,
      input: {
        subject: { type: 'text' },
        secret: { type: 'text', required: false },
        file: { type: 'document', required: false },
      },
      outputSchema: JSON.stringify({
        type: 'object',
        additionalProperties: false,
        required: ['category', 'total', 'echo'],
        properties: {
          category: { type: 'string' },
          total: { type: 'number' },
          echo: { type: 'string' },
        },
      }),
      comparators: {
        fields: {
          category: { compare: 'exact' },
          total: { compare: 'number', tolerance: 0 },
          echo: { compare: 'exact' },
        },
        listKeys: {},
      },
      notStored: { input: ['secret'], output: ['echo'] },
      content: { ...base.content, messageTemplate: '{{subject}} {{secret}}', descriptions: {} },
    };
  };

  /** An agent with its active version 1.0, a draft 1.1 that asks for another model, and cases. */
  const setUp = async (name: string, cases = ['first', 'second']) => {
    const definition = definitionOf(name);
    app.get(ToolsAgentRegistryService, { strict: false }).register(definition, options);
    await app.get(ToolsLoadAgentsService, { strict: false }).onApplicationBootstrap();
    const [major] = await rows(sql`
      SELECT m.id, m.state, m.checked_at FROM tools_agent_major m
      JOIN tools_agent a ON a.id = m.agent_id WHERE a.code = ${definition.code}
    `);
    const [active] = await rows(
      sql`SELECT id FROM tools_agent_version WHERE major_id = ${major.id}`,
    );
    const draftId = randomUUID();
    await db.execute(sql`
      INSERT INTO tools_agent_version (id, major_id, minor, status, provider, model, effort,
        max_tokens, system_prompt, message_template, descriptions, created_at, updated_at)
      SELECT ${draftId}, major_id, 1, 'DRAFT', provider, 'candidate-model', effort, max_tokens,
        system_prompt, message_template, descriptions, NOW(), NOW()
      FROM tools_agent_version WHERE id = ${active.id}
    `);
    for (const subject of cases) {
      await runner.createCase(definition, {
        name: subject,
        startingData: { subject },
        expectedValues: { category: 'BUG', total: 10 },
      });
    }

    return { definition, majorId: major.id, activeId: active.id, draftId };
  };

  const graphql = (accountId: string, query: string, variables: object) =>
    request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${tokens.get(accountId)}`)
      .send({ query, variables });

  const start = (candidateVersionId: string, repetitions?: number, accountId = TESTER_ID) => {
    const id = randomUUID();
    return graphql(
      accountId,
      `
        mutation ($payload: ToolsStartAgentBatteryRunInput!) {
          toolsStartAgentBatteryRun(payload: $payload)
        }
      `,
      { payload: { id, candidateVersionId, repetitions } },
    ).then((response) => ({ id, errors: response.body.errors }));
  };

  const batteryOf = async (id: string) =>
    (await rows(sql`SELECT * FROM tools_agent_battery_run WHERE id = ${id}`))[0];

  const until = async (condition: () => Promise<boolean> | boolean) => {
    for (let attempt = 0; attempt < 200; attempt++) {
      if (await condition()) return;
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    throw new Error('The condition was not met');
  };

  // Only COMPLETED: another spec that boots on this database fails every unfinished battery, and
  // the one that runs here then writes its results over that.
  const completed = async (id: string) => {
    await until(async () => (await batteryOf(id))?.status === 'COMPLETED');
    return batteryOf(id);
  };

  /** Holds every provider call until it is released. */
  const hold = () => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    provider.during = () => gate;
    return release;
  };

  const run = async (draftId: string, repetitions?: number) => {
    const { id, errors } = await start(draftId, repetitions);
    expect(errors).toBeUndefined();
    return completed(id);
  };

  const resultsOf = (batteryRunId: string) =>
    rows(sql`
      SELECT * FROM tools_agent_battery_result WHERE battery_run_id = ${batteryRunId}
      ORDER BY row_id
    `);

  const comparisonOf = async (id: string) =>
    (
      await graphql(
        TESTER_ID,
        `
          query ($id: ID!) {
            toolsGetComparisonAgentBatteryResult(id: $id) {
              candidateVersionId
              activeVersionId
              hasPassed
              comparedCases
              errorCaseIds
              fields {
                field
                cases
                candidateHits
                activeHits
                difference
                isWorse
                isUnstable
              }
              versions {
                versionId
                inputTokens
                outputTokens
              }
              differingCases {
                agentCaseId
                fields
              }
            }
          }
        `,
        { id },
      )
    ).body.data.toolsGetComparisonAgentBatteryResult;

  const statusCodeOf = (errors: any) => errors[0].extensions.originalError.statusCode;

  beforeAll(async () => {
    ({ app, db, tokens, close } = await bootAgentApp([provider], {
      [TESTER_ID]: [
        'tools.agentBatteryRun.start',
        'tools.agentBatteryResult.get',
        'tools.agentVersion.activate',
        'tools.agent.get',
      ],
      [OUTSIDER_ID]: ['tools.agentBatteryRun.get'],
    }));
    runner = app.get<IToolsAgentRunner>(TOOLS_AGENT_RUNNER, { strict: false });
    service = app.get(ToolsAgentBatteryService, { strict: false });
    service.retryDelaysMs = [1, 1, 1];
  });

  beforeEach(() => {
    provider.reset();
    prepared.length = 0;
    read.length = 0;
  });

  afterAll(async () => {
    await deleteAgents(db, `e2e-bat-%${RUN_KEY}`);
    await close();
  });

  it('refuses a start without cases, permission, a valid repetition or another version', async () => {
    const empty = await setUp('empty', []);
    const { draftId, activeId } = await setUp('refused');

    expect(statusCodeOf((await start(empty.draftId)).errors)).toBe(400);
    expect(statusCodeOf((await start(draftId, 2)).errors)).toBe(400);
    expect(statusCodeOf((await start(activeId)).errors)).toBe(400);
    expect(statusCodeOf((await start(draftId, 1, OUTSIDER_ID)).errors)).toBe(403);
    expect(
      await rows(sql`SELECT id FROM tools_agent_battery_run
      WHERE candidate_version_id IN (${empty.draftId}, ${draftId}, ${activeId})`),
    ).toEqual([]);
    expect(provider.calls).toEqual([]);
  });

  it('prepares each case once and judges a field by the majority of its repetitions', async () => {
    const { draftId, activeId } = await setUp('majority');
    // The candidate misses `total` once in one case and always misses `category` in the other.
    provider.script = ({ model, text }, call) => {
      if (model !== 'candidate-model') return {};
      if (text.startsWith('first')) return call === 2 ? { total: 11 } : {};
      return { category: 'QUESTION' };
    };

    const battery = await run(draftId, 3);

    expect(battery).toMatchObject({
      status: 'COMPLETED',
      has_passed: false,
      repetitions: 3,
      threshold: 0,
      active_version_id: activeId,
      account_id: TESTER_ID,
    });
    expect(battery.finished_at).not.toBeNull();
    expect(prepared).toHaveLength(2);
    expect(provider.calls).toHaveLength(2 * 2 * 3);
    expect(new Set(provider.calls.map((call) => call.text))).toEqual(
      new Set(['first prepared-secret', 'second prepared-secret']),
    );
    const results = await resultsOf(battery.id);
    expect(results).toHaveLength(12);
    expect(JSON.stringify(results)).not.toContain('private-echo');
    expect(JSON.stringify(results)).not.toContain('prepared-secret');

    const comparison = await comparisonOf(battery.id);
    expect(comparison.fields).toEqual([
      {
        field: 'category',
        cases: 2,
        candidateHits: 1,
        activeHits: 2,
        difference: -1,
        isWorse: true,
        isUnstable: false,
      },
      {
        field: 'total',
        cases: 2,
        candidateHits: 2,
        activeHits: 2,
        difference: 0,
        isWorse: false,
        isUnstable: true,
      },
    ]);
    expect(comparison.differingCases).toEqual([
      { agentCaseId: expect.any(String), fields: ['category'] },
    ]);
    expect(comparison.versions).toEqual(
      expect.arrayContaining([
        { versionId: draftId, inputTokens: 600, outputTokens: 120 },
        { versionId: activeId, inputTokens: 600, outputTokens: 120 },
      ]),
    );
  });

  it('passes within the threshold, and the activation then needs no reason', async () => {
    const { definition, draftId } = await setUp('threshold');
    await db.execute(sql`UPDATE tools_agent SET threshold = 1 WHERE code = ${definition.code}`);
    provider.script = ({ model, text }) =>
      model === 'candidate-model' && text.startsWith('first') ? { total: 11 } : {};

    const battery = await run(draftId);
    const activation = await graphql(
      TESTER_ID,
      `
        mutation ($payload: ToolsActivateAgentVersionInput!) {
          toolsActivateAgentVersion(payload: $payload)
        }
      `,
      { payload: { id: draftId } },
    );

    expect(battery).toMatchObject({ has_passed: true, threshold: 1 });
    expect(activation.body.errors).toBeUndefined();
  });

  it('keeps a failed case as an error, finishes the others and does not pass', async () => {
    const { draftId } = await setUp('failing', ['first', 'second', 'broken']);
    provider.script = ({ model, text }) => {
      if (model !== 'candidate-model') return {};
      return text.startsWith('second') ? 'not-json secret-answer' : {};
    };

    const battery = await run(draftId);
    const results = await resultsOf(battery.id);
    const errors = results.filter((row) => row.error).map((row) => row.error);

    expect(battery).toMatchObject({ status: 'COMPLETED', has_passed: false });
    expect(results).toHaveLength(6);
    expect(errors).toHaveLength(3);
    expect(errors.join(' ')).not.toMatch(/secret-answer|secret-of-the-consumer/);
    expect(results.filter((row) => row.error).every((row) => row.hits === null)).toBe(true);
    // The answer that was not valid spent its tokens.
    expect(results.filter((row) => row.error && row.input_tokens === 100)).toHaveLength(1);
    const comparison = await comparisonOf(battery.id);
    expect(comparison.comparedCases).toBe(1);
    expect(comparison.errorCaseIds).toHaveLength(2);
  });

  it('retries a busy provider instead of failing the case', async () => {
    const { draftId } = await setUp('busy', ['only']);
    provider.script = (_request, call) =>
      call < 3 ? new ToolsAgentRunError('PROVIDER_FAILED', 'status 429') : {};

    const battery = await run(draftId);

    expect(battery.has_passed).toBe(true);
    expect(provider.calls).toHaveLength(6);
  });

  it('runs only the candidate and gives no verdict without an active version', async () => {
    const { draftId, activeId } = await setUp('alone');
    await db.execute(sql`UPDATE tools_agent_version SET status = 'RETIRED' WHERE id = ${activeId}`);

    const battery = await run(draftId);

    expect(battery).toMatchObject({ has_passed: null, active_version_id: null });
    expect(provider.calls.map((call) => call.model)).toEqual([
      'candidate-model',
      'candidate-model',
    ]);
    const comparison = await comparisonOf(battery.id);
    expect(comparison.fields[0]).toMatchObject({
      candidateHits: 2,
      activeHits: null,
      difference: null,
      isWorse: false,
    });
  });

  it('has no effect on runs, corrections, the agent state, the limit or the use figures', async () => {
    const { definition, draftId, majorId } = await setUp('no-effect', ['only']);
    await db.execute(
      sql`UPDATE tools_agent SET monthly_token_limit = 0 WHERE code = ${definition.code}`,
    );
    const stateOf = () =>
      rows(sql`SELECT state, checked_at FROM tools_agent_major WHERE id = ${majorId}`);
    const before = await stateOf();
    provider.script = () => new ToolsAgentRunError('REJECTED_CREDENTIAL', 'status 401');

    await run(draftId);
    provider.script = () => ({});
    const battery = await run(draftId);

    expect(battery.has_passed).toBe(true);
    expect(await stateOf()).toEqual(before);
    expect(
      await rows(sql`SELECT r.id FROM tools_agent_run r JOIN tools_agent_version v
        ON v.id = r.version_id WHERE v.major_id = ${majorId}`),
    ).toEqual([]);
  });

  it('reads a stored document again from its reference', async () => {
    const { definition, draftId } = await setUp('document', []);
    await runner.createCase(definition, {
      name: 'doc',
      input: {
        subject: 'doc',
        file: { mediaType: 'application/pdf', reference: 'stored-1' },
      },
      expectedValues: { total: 10 },
    });

    const battery = await run(draftId);

    expect(battery.has_passed).toBe(true);
    expect(read).toEqual(['stored-1']);
    expect(provider.calls[0].documents).toHaveLength(1);
  });

  it('answers the start at once and runs one battery at a time', async () => {
    const { draftId } = await setUp('queued', ['only']);
    const release = hold();

    const first = await start(draftId);
    const second = await start(draftId);
    await until(() => provider.calls.length === 2);
    // Time for the second one to call the provider, were it running.
    await new Promise((resolve) => setTimeout(resolve, 300));

    expect([first.errors, second.errors]).toEqual([undefined, undefined]);
    expect((await batteryOf(second.id)).status).toBe('PENDING');
    expect(await resultsOf(first.id)).toEqual([]);
    expect(provider.calls).toHaveLength(2);
    release();
    await completed(first.id);
    await completed(second.id);
  });

  it('fails at boot the batteries a stopped process left, and no finished one', async () => {
    const { draftId, majorId } = await setUp('boot', ['only']);
    const done = await run(draftId);
    const ids = Object.fromEntries(
      ['PENDING', 'RUNNING', 'FAILED'].map((status) => [status, randomUUID()]),
    );
    for (const [status, id] of Object.entries(ids)) {
      await db.execute(sql`
        INSERT INTO tools_agent_battery_run (id, major_id, candidate_version_id, repetitions,
          threshold, status, account_id, account_username, created_at, updated_at)
        VALUES (${id}, ${majorId}, ${draftId}, 1, 0, ${status}, ${TESTER_ID}, 'tester', NOW(), NOW())
      `);
    }
    const log = vi.spyOn(Logger.prototype, 'log');

    await service.onApplicationBootstrap();

    for (const id of [ids.PENDING, ids.RUNNING]) {
      expect(await batteryOf(id)).toMatchObject({ status: 'FAILED', has_passed: null });
      expect((await batteryOf(id)).finished_at).not.toBeNull();
      expect(await resultsOf(id)).toEqual([]);
    }
    expect((await batteryOf(ids.FAILED)).finished_at).toBeNull();
    expect(await batteryOf(done.id)).toEqual(done);
    expect(log).toHaveBeenCalledWith(expect.stringMatching(/2 agent batter/));
    log.mockClear();
    await service.onApplicationBootstrap();
    expect(log).not.toHaveBeenCalled();
  });

  it('completes a battery that another instance marked as failed while it ran', async () => {
    const { draftId } = await setUp('other-boot', ['only']);
    const release = hold();
    const { id } = await start(draftId);
    await until(() => provider.calls.length === 2);

    await service.onApplicationBootstrap();
    expect((await batteryOf(id)).status).toBe('FAILED');
    release();

    expect(await completed(id)).toMatchObject({ has_passed: true });
    expect(await resultsOf(id)).toHaveLength(2);
  });

  it('writes nothing and logs no error when its candidate is deleted while it runs', async () => {
    const { draftId } = await setUp('deleted');
    const other = await setUp('after-deleted', ['only']);
    const error = vi.spyOn(Logger.prototype, 'error');
    provider.during = async () => {
      await db.execute(sql`DELETE FROM tools_agent_version WHERE id = ${draftId}`);
    };

    const { id } = await start(draftId);
    // One battery at a time: when the next one completes, this one has ended.
    await run(other.draftId);

    expect(await batteryOf(id)).toBeUndefined();
    expect(await resultsOf(id)).toEqual([]);
    expect(error).not.toHaveBeenCalled();
  });

  describe('secret values of an answer', () => {
    const SECRET = 'sentinel-secret';

    const setUpSecret = async (name: string, removeSecrets: (output: any) => any) => {
      const definition = definitionOf(name);
      app
        .get(ToolsAgentRegistryService, { strict: false })
        .register(definition, { ...options, removeSecrets });
      await app.get(ToolsLoadAgentsService, { strict: false }).onApplicationBootstrap();
      const [major] = await rows(sql`
        SELECT m.id FROM tools_agent_major m JOIN tools_agent a ON a.id = m.agent_id
        WHERE a.code = ${definition.code}
      `);
      const draftId = randomUUID();
      await db.execute(sql`
        INSERT INTO tools_agent_version (id, major_id, minor, status, provider, model, effort,
          max_tokens, system_prompt, message_template, descriptions, created_at, updated_at)
        SELECT ${draftId}, major_id, 1, 'DRAFT', provider, 'candidate-model', effort, max_tokens,
          system_prompt, message_template, descriptions, NOW(), NOW()
        FROM tools_agent_version WHERE major_id = ${major.id}
      `);

      return { definition, draftId };
    };

    const createCase = (definition: ToolsAgentDefinition<Input, typeof RIGHT>) =>
      runner.createCase(definition, {
        name: 'secret',
        startingData: { subject: 'first' },
        expectedValues: { category: SECRET, total: 10 },
      });

    it('neither stores nor judges them in a result', async () => {
      const { definition, draftId } = await setUpSecret(
        'secret',
        ({ category: _secret, ...rest }) => rest,
      );
      await createCase(definition);
      provider.script = () => ({ category: SECRET });

      const battery = await run(draftId);

      const results = await resultsOf(battery.id);
      expect(results).toHaveLength(2);
      for (const result of results) {
        expect(result.output).toEqual({ total: 10 });
        expect(result.hits).toEqual({ total: true });
      }
      expect(JSON.stringify(results)).not.toContain(SECRET);
    });

    it('ends a case in error, without answer or message, when they cannot be removed', async () => {
      const removal = { fails: false };
      const { definition, draftId } = await setUpSecret('secret-broken', (output) => {
        if (removal.fails) throw new Error(SECRET);
        const { category: _secret, ...rest } = output;
        return rest;
      });
      await createCase(definition);
      removal.fails = true;
      provider.script = () => ({ category: SECRET });

      const battery = await run(draftId);

      const results = await resultsOf(battery.id);
      expect(results).toHaveLength(2);
      for (const result of results) {
        expect(result.output).toBeNull();
        expect(result.error).toContain('secret values');
        expect(result.input_tokens).toBe(100);
      }
      expect(JSON.stringify(results)).not.toContain(SECRET);
    });
  });
});
