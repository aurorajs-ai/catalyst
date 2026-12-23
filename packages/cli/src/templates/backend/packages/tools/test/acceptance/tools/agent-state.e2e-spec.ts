/**
 * E2E — the state of an agent (change `add-agent-manager`, tasks 5.7 and 5.8): the check after a
 * boot, after an activation and on request, and what a run leaves.
 */
import { ToolsDrizzleAgentMajorRepository } from '@app/tools/agent-major/index.js';
import {
  ToolsAgentRegistryService,
  ToolsLoadAgentsService,
} from '@app/tools/agent/shared/services/index.js';
import { ToolsOpenAiCompatibleAgentProviderService } from '@app/tools/openai-compatible/index.js';
import {
  TOOLS_AGENT_RUNNER,
  ToolsAgentRunError,
  type IToolsAgentRunner,
  type ToolsAgentDefinition,
  type ToolsAgentRunErrorCode,
} from '@bridges/tools/agent/index.js';
import { sql } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import {
  agentDefinition,
  bootAgentApp,
  deleteAgents,
  FAKE_USAGE,
  FakeAgentProvider,
} from './agent.fixture.js';

const RUN_KEY = randomUUID().slice(0, 8);
const ADMIN_ID = randomUUID();
const OTHER_ID = randomUUID();
const INPUT = { subject: 'Broken', body: 'It broke' };

describe('tools agent state (e2e)', () => {
  const provider = new FakeAgentProvider();
  let context: Awaited<ReturnType<typeof bootAgentApp>>;
  let runner: IToolsAgentRunner;

  const rows = async (query: ReturnType<typeof sql>) =>
    (await context.db.execute<Record<string, any>>(query)).rows;

  const majorOf = async (code: string) =>
    (
      await rows(sql`
        SELECT m.* FROM tools_agent_major m JOIN tools_agent a ON a.id = m.agent_id
        WHERE a.code = ${code}
      `)
    )[0];

  const definitionOf = (name: string): ToolsAgentDefinition<unknown, unknown> =>
    agentDefinition(`e2e-state-${name}-${RUN_KEY}`);

  const boot = () =>
    context.app.get(ToolsLoadAgentsService, { strict: false }).onApplicationBootstrap();

  const register = (definition: ToolsAgentDefinition<unknown, unknown>) =>
    context.app.get(ToolsAgentRegistryService, { strict: false }).register(definition);

  /** Boots with a new agent and waits for the check that the boot does not wait for. */
  const declare = async (name: string) => {
    const definition = definitionOf(name);
    register(definition);
    await boot();
    await checked(definition.code);

    return definition;
  };

  const checked = (code: string) =>
    vi.waitFor(async () => expect((await majorOf(code)).checked_at).not.toBeNull());

  const addVersion = async (
    definition: ToolsAgentDefinition<unknown, unknown>,
    status: 'ACTIVE' | 'DRAFT',
    model = 'next-model',
    providerName = 'fake',
  ) => {
    const major = await majorOf(definition.code);
    const id = randomUUID();
    if (status === 'ACTIVE') {
      await context.db.execute(sql`UPDATE tools_agent_version SET status = 'RETIRED'
        WHERE major_id = ${major.id} AND status = 'ACTIVE'`);
    }
    await context.db.execute(sql`
      INSERT INTO tools_agent_version (id, major_id, minor, status, provider, model, effort,
        max_tokens, system_prompt, message_template, descriptions, created_at, updated_at)
      SELECT ${id}, major_id, 1, ${status}, ${providerName}, ${model}, effort,
        max_tokens, system_prompt, message_template, descriptions, NOW(), NOW()
      FROM tools_agent_version WHERE major_id = ${major.id} AND minor = 0
    `);

    return id;
  };

  const gql = async (query: string, variables: object, accountId = ADMIN_ID) => {
    const res = await request(context.app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${context.tokens.get(accountId)}`)
      .send({ query, variables });

    return {
      data: res.body.data,
      errors: res.body.errors ? JSON.stringify(res.body.errors) : undefined,
    };
  };

  const checkState = (id: string, accountId = ADMIN_ID) =>
    gql(
      `mutation ($id: ID!) { toolsCheckStateAgentMajor(id: $id) {
        id state stateMessage checkedAt modelRetiresAt modelWarning } }`,
      { id },
      accountId,
    );

  const activate = (id: string) =>
    gql(
      `mutation ($payload: ToolsActivateAgentVersionInput!) {
        toolsActivateAgentVersion(payload: $payload) }`,
      { payload: { id, reason: 'Fixed' } },
    );

  const rejected = (code: ToolsAgentRunErrorCode, message = 'The fake request failed') =>
    new ToolsAgentRunError(code, message);

  const failingRun = async (definition: ToolsAgentDefinition<unknown, unknown>, error: Error) => {
    provider.failure = error;
    await expect(runner.run(definition, INPUT)).rejects.toBe(error);
    provider.failure = null;
  };

  /** State and the instants that any write of the row moves. */
  const stampOf = async (code: string) => {
    const { state, state_message, checked_at, updated_at } = await majorOf(code);

    return { state, state_message, checked_at, updated_at };
  };

  beforeAll(async () => {
    // Never reached: the adapter refuses documents before any call.
    process.env.TOOLS_ASSISTANT_LOCAL_MODEL_URL = 'http://127.0.0.1:1';
    const local = new ToolsOpenAiCompatibleAgentProviderService({
      createFetch: () => fetch,
    } as never);
    context = await bootAgentApp([provider, local], {
      [ADMIN_ID]: ['tools.agentMajor.checkState', 'tools.agentVersion.activate'],
      [OTHER_ID]: ['tools.agentMajor.get'],
    });
    runner = context.app.get<IToolsAgentRunner>(TOOLS_AGENT_RUNNER, { strict: false });
  }, 120_000);

  beforeEach(() => provider.reset());

  afterAll(async () => {
    if (!context) return;
    await deleteAgents(context.db, `e2e-state-%-${RUN_KEY}`);
    await context.close();
  });

  describe('after the boot', () => {
    it('does not wait for the checks', async () => {
      const definition = definitionOf('pending');
      provider.checkResult = () => new Promise(() => {});
      register(definition);

      await boot();

      await vi.waitFor(() => expect(provider.checked).not.toHaveLength(0));
      expect(await majorOf(definition.code)).toMatchObject({ state: null, checked_at: null });
    });

    it('asks for the active version and records that it is ready', async () => {
      const definition = await declare('ready');

      expect(await majorOf(definition.code)).toMatchObject({
        state: 'READY',
        state_message: null,
        model_retires_at: null,
        model_warning: null,
      });
      expect(provider.checked).toContainEqual({
        model: 'fake-model',
        effort: 'low',
        maxTokens: 1000,
        takesDocuments: false,
      });
    });

    it('records what failed, and the retirement of the model', async () => {
      provider.checkResult = async () => ({
        ok: false,
        message: 'The environment variable FAKE_KEY has no value',
      });
      const missing = await declare('missing');
      expect(await majorOf(missing.code)).toMatchObject({
        state: 'ERROR',
        state_message: 'The environment variable FAKE_KEY has no value',
      });
      // A later boot asks again for every declared agent, this one included.
      provider.checkResult = async () => ({
        ok: true,
        modelRetiresAt: '2027-04-01',
        modelWarning: 'The provider deprecated the model',
      });
      const retiring = definitionOf('retiring');
      register(retiring);
      await boot();

      await vi.waitFor(async () =>
        expect(await majorOf(retiring.code)).toMatchObject({
          state: 'READY',
          model_retires_at: expect.anything(),
          model_warning: 'The provider deprecated the model',
        }),
      );
      const [{ day }] = await rows(sql`SELECT model_retires_at::text AS day
        FROM tools_agent_major WHERE id = ${(await majorOf(retiring.code)).id}`);
      expect(day).toBe('2027-04-01');
    });

    it('checks the other agents when the check of one breaks', async () => {
      const broken = definitionOf('broken');
      const fine = definitionOf('fine');
      provider.checkResult = async ({ model }) => {
        if (model === 'broken-model') throw new Error('boom');
        return { ok: true };
      };
      register({ ...broken, content: { ...broken.content, model: 'broken-model' } });
      register(fine);

      await boot();

      await checked(fine.code);
      expect((await majorOf(broken.code)).state).toBeNull();
    });
  });

  describe('on request', () => {
    it('returns the fresh state', async () => {
      provider.checkResult = async () => ({ ok: false, message: 'Rejected' });
      const definition = await declare('request');
      const { id } = await majorOf(definition.code);

      const failed = await checkState(id);
      provider.checkResult = async () => ({ ok: true });
      const fixed = await checkState(id);

      expect(failed.data.toolsCheckStateAgentMajor).toMatchObject({
        id,
        state: 'ERROR',
        stateMessage: 'Rejected',
        checkedAt: expect.anything(),
      });
      expect(fixed.data.toolsCheckStateAgentMajor).toMatchObject({
        state: 'READY',
        stateMessage: null,
      });
    });

    it('answers over REST too', async () => {
      const definition = await declare('rest');
      const { id } = await majorOf(definition.code);
      provider.checkResult = async () => ({ ok: false, message: 'Down' });

      const res = await request(context.app.getHttpServer())
        .post(`/tools/agent-major/check-state/${id}`)
        .set('Authorization', `Bearer ${context.tokens.get(ADMIN_ID)}`)
        .expect(201);

      expect(res.body).toMatchObject({ id, state: 'ERROR', stateMessage: 'Down' });
    });

    it('names a provider that has no adapter', async () => {
      const definition = await declare('adapter');
      await addVersion(definition, 'ACTIVE', 'next-model', 'gone');

      const res = await checkState((await majorOf(definition.code)).id);

      expect(res.data.toolsCheckStateAgentMajor.state).toBe('ERROR');
      expect(res.data.toolsCheckStateAgentMajor.stateMessage).toContain('gone');
    });

    it('needs its permission and an existing major version', async () => {
      const definition = await declare('permission');
      const { id } = await majorOf(definition.code);

      expect((await checkState(id, OTHER_ID)).errors).toContain('FORBIDDEN');
      expect((await checkState(randomUUID())).errors).toContain('404');
    });
  });

  describe('after an activation', () => {
    it('records the check of the activated version', async () => {
      provider.checkResult = async () => ({ ok: false, message: 'Rejected' });
      const definition = await declare('activation');
      const id = await addVersion(definition, 'DRAFT');
      provider.checkResult = async () => ({ ok: true, modelWarning: 'Deprecated' });

      const res = await activate(id);

      expect(res.errors).toBeUndefined();
      expect(await majorOf(definition.code)).toMatchObject({
        state: 'READY',
        state_message: null,
        model_warning: 'Deprecated',
      });
    });

    it('activates the version even when its state cannot be written', async () => {
      const definition = await declare('activation-unwritable');
      const id = await addVersion(definition, 'DRAFT');
      const update = vi
        .spyOn(context.app.get(ToolsDrizzleAgentMajorRepository, { strict: false }), 'updateById')
        .mockRejectedValue(new Error('no database'));

      const res = await activate(id);

      expect(res.errors).toBeUndefined();
      expect(update).toHaveBeenCalled();
      update.mockRestore();
      const [{ status }] = await rows(sql`SELECT status FROM tools_agent_version WHERE id = ${id}`);
      expect(status).toBe('ACTIVE');
    });
  });

  describe('an agent with a document input', () => {
    it('is not activated on a provider that reads none, and keeps its version', async () => {
      const base = definitionOf('documents');
      const definition = {
        ...base,
        input: { ...base.input, attachment: { type: 'document' as const } },
      };
      register(definition);
      await boot();
      await checked(definition.code);
      const id = await addVersion(definition, 'DRAFT', 'some-model', 'openai-compatible');
      await context.db.execute(
        sql`UPDATE tools_agent_version SET effort = 'none' WHERE id = ${id}`,
      );

      const res = await activate(id);

      expect(res.errors).toContain('documents');
      const versions = await rows(sql`SELECT minor, status FROM tools_agent_version
        WHERE major_id = ${(await majorOf(definition.code)).id} ORDER BY minor`);
      expect(versions).toEqual([
        { minor: 0, status: 'ACTIVE' },
        { minor: 1, status: 'DRAFT' },
      ]);
    });
  });

  describe('after a run', () => {
    it.each([
      ['REJECTED_CREDENTIAL', 'The fake account was refused', 'credential'],
      ['MISSING_CONFIGURATION', 'The environment variable FAKE_KEY has no value', 'FAKE_KEY'],
      ['UNUSABLE_MODEL', 'The fake request failed (status 404)', 'fake-model'],
    ] as const)('sets ERROR on %s, and READY on the next good run', async (code, message, told) => {
      const definition = await declare(code.toLowerCase().replaceAll('_', '-'));

      await failingRun(definition, rejected(code, message));
      const failed = await majorOf(definition.code);
      await runner.run(definition, INPUT);

      expect(failed.state).toBe('ERROR');
      expect(failed.state_message).toContain(message);
      expect(failed.state_message).toContain(told);
      expect(await majorOf(definition.code)).toMatchObject({ state: 'READY', state_message: null });
    });

    it('writes nothing when the state does not change', async () => {
      const definition = await declare('unchanged');
      const ready = await stampOf(definition.code);

      await runner.run(definition, INPUT);
      expect(await stampOf(definition.code)).toEqual(ready);

      await failingRun(definition, rejected('REJECTED_CREDENTIAL'));
      const failed = await stampOf(definition.code);
      await failingRun(definition, rejected('REJECTED_CREDENTIAL'));

      expect(await stampOf(definition.code)).toEqual(failed);
    });

    it.each(['PROVIDER_FAILED', 'REQUEST_REJECTED', 'MAX_TOKENS'] as const)(
      'keeps the state on %s',
      async (code) => {
        const definition = await declare(`keep-${code.toLowerCase().replaceAll('_', '-')}`);
        const before = await stampOf(definition.code);

        await failingRun(definition, rejected(code));

        expect(await stampOf(definition.code)).toEqual(before);
      },
    );

    it('keeps the state on an invalid answer and on a stream the consumer stops', async () => {
      const definition = await declare('keep-answer');
      await failingRun(definition, rejected('REJECTED_CREDENTIAL'));
      const before = await stampOf(definition.code);

      for await (const _event of runner.stream(definition, INPUT)) break;
      provider.answer = { text: '{}', model: 'fake-answered', usage: FAKE_USAGE };
      await expect(runner.run(definition, INPUT)).rejects.toMatchObject({ code: 'INVALID_ANSWER' });

      expect(await stampOf(definition.code)).toEqual(before);
    });

    it('keeps the state on a pinned version', async () => {
      const definition = await declare('pinned');
      const before = await stampOf(definition.code);

      provider.failure = rejected('REJECTED_CREDENTIAL');
      await expect(runner.run(definition, INPUT, { pinnedMinor: 0 })).rejects.toThrow();

      expect(await stampOf(definition.code)).toEqual(before);
    });

    it('ignores the result of a version that is no longer active when it ends', async () => {
      const definition = await declare('race');
      const before = await stampOf(definition.code);
      provider.during = async () => {
        await addVersion(definition, 'ACTIVE');
      };

      await failingRun(definition, rejected('REJECTED_CREDENTIAL'));

      expect(await stampOf(definition.code)).toEqual(before);
    });

    it('follows a stream and a deferred call', async () => {
      const definition = await declare('flows');
      const stateAfter = async (call: () => Promise<unknown>) => {
        await call().catch(() => {});
        return (await majorOf(definition.code)).state;
      };
      const stream = async () => {
        for await (const _event of runner.stream(definition, INPUT));
      };

      provider.failure = rejected('REJECTED_CREDENTIAL');
      expect(await stateAfter(stream)).toBe('ERROR');
      provider.failure = null;
      expect(await stateAfter(stream)).toBe('READY');

      provider.failure = rejected('UNUSABLE_MODEL');
      expect(await stateAfter(() => runner.submit(definition, INPUT))).toBe('ERROR');

      provider.failure = null;
      const good = await runner.submit(definition, INPUT);
      provider.deferred = { status: 'ANSWERED', answer: provider.answer };
      expect(await stateAfter(() => runner.collect(definition, good.reference))).toBe('READY');

      const bad = await runner.submit(definition, INPUT);
      provider.deferred = { status: 'FAILED', error: rejected('REJECTED_CREDENTIAL') };
      expect(await stateAfter(() => runner.collect(definition, bad.reference))).toBe('ERROR');
    });

    it('records a credential rejected while it asks for a deferred answer', async () => {
      const definition = await declare('collect-rejected');
      const { reference } = await runner.submit(definition, INPUT);
      const collect = vi
        .spyOn(provider, 'collect')
        .mockRejectedValueOnce(rejected('REJECTED_CREDENTIAL'));

      await expect(runner.collect(definition, reference)).rejects.toMatchObject({
        code: 'REJECTED_CREDENTIAL',
      });
      collect.mockRestore();

      expect((await majorOf(definition.code)).state).toBe('ERROR');
    });

    it('never stops a run, and a state that cannot be written does not break it', async () => {
      const definition = await declare('unwritable');
      await failingRun(definition, rejected('REJECTED_CREDENTIAL'));
      const update = vi
        .spyOn(context.app.get(ToolsDrizzleAgentMajorRepository, { strict: false }), 'updateById')
        .mockRejectedValue(new Error('no database'));

      await expect(runner.run(definition, INPUT)).resolves.toMatchObject({ usage: FAKE_USAGE });

      expect(update).toHaveBeenCalled();
      expect((await majorOf(definition.code)).state).toBe('ERROR');
    });
  });
});
