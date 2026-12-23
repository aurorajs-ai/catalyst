/**
 * E2E — the runner of the agent manager and its run record (change `add-agent-manager`, tasks 5.3
 * and 5.4).
 *
 * Boots the real `AppModule` with fake agent providers, so no call leaves the machine. Agents are
 * declared per test and written by the real loader.
 */
import {
  TOOLS_AGENT_PROVIDERS,
  type ToolsAgentProvider,
  type ToolsAgentProviderAnswer,
  type ToolsAgentProviderDeferredResult,
  type ToolsAgentProviderRequest,
  type ToolsAgentProviderStreamEvent,
} from '@app/tools/agent/domain/index.js';
import {
  ToolsAgentRegistryService,
  ToolsLoadAgentsService,
} from '@app/tools/agent/shared/services/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import {
  TOOLS_AGENT_RUNNER,
  ToolsAgentRunError,
  type IToolsAgentRunner,
  type ToolsAgentDefinition,
} from '@bridges/tools/agent/index.js';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { randomUUID } from 'node:crypto';
import { AppModule } from '../../../src/app.module.js';
import { agentDefinition, deleteAgents } from './agent.fixture.js';

const RUN_KEY = randomUUID().slice(0, 8);
const USAGE = { inputTokens: 100, outputTokens: 20 };
const ANSWER = '{"category":"BUG","note":"secret-note"}';

interface Input {
  subject: string;
  secret: string;
  file?: { mediaType: string; content: Buffer; reference?: string };
  turns?: { role: 'user' | 'assistant'; content: string }[];
}
interface Output {
  category: string;
  note: string;
}

class FakeProvider implements ToolsAgentProvider {
  readonly name = 'fake';
  capabilities = {
    documents: true,
    streaming: true,
    deferred: true,
    effortLevels: ['low', 'high'],
  };
  calls: ToolsAgentProviderRequest[] = [];
  answer: ToolsAgentProviderAnswer = { text: ANSWER, model: 'fake-answered', usage: USAGE };
  failure: Error | null = null;
  deferred: ToolsAgentProviderDeferredResult = { status: 'PENDING' };

  reset(): void {
    this.capabilities = {
      documents: true,
      streaming: true,
      deferred: true,
      effortLevels: ['low', 'high'],
    };
    this.calls = [];
    this.answer = { text: ANSWER, model: 'fake-answered', usage: USAGE };
    this.failure = null;
    this.deferred = { status: 'PENDING' };
  }

  isConfigured(): boolean {
    return true;
  }

  async check() {
    return { ok: true };
  }

  async generate(request: ToolsAgentProviderRequest): Promise<ToolsAgentProviderAnswer> {
    this.calls.push(request);
    if (this.failure) throw this.failure;
    return this.answer;
  }

  async *stream(request: ToolsAgentProviderRequest): AsyncGenerator<ToolsAgentProviderStreamEvent> {
    this.calls.push(request);
    yield { type: 'usage', usage: { inputTokens: 100, outputTokens: 1 }, model: 'fake-answered' };
    yield { type: 'text-delta', text: this.answer.text.slice(0, 5) };
    if (this.failure) throw this.failure;
    yield { type: 'text-delta', text: this.answer.text.slice(5) };
    yield { type: 'answer', answer: this.answer };
  }

  async submit(request: ToolsAgentProviderRequest) {
    this.calls.push(request);
    if (this.failure) throw this.failure;
    return { reference: `batch-${randomUUID()}` };
  }

  async collect(): Promise<ToolsAgentProviderDeferredResult> {
    if (this.failure) throw this.failure;
    return this.deferred;
  }
}

describe('tools agent runner (e2e)', () => {
  const provider = new FakeProvider();
  let app: INestApplication;
  let db: NodePgDatabase;
  let runner: IToolsAgentRunner;

  const rows = async (query: ReturnType<typeof sql>) =>
    (await db.execute<Record<string, any>>(query)).rows;

  const runsOf = (code: string) =>
    rows(sql`
      SELECT r.*, v.minor FROM tools_agent_run r
      JOIN tools_agent_version v ON v.id = r.version_id
      JOIN tools_agent_major m ON m.id = v.major_id
      JOIN tools_agent a ON a.id = m.agent_id
      WHERE a.code = ${code} ORDER BY r.row_id
    `);

  const definitionOf = (name: string, major = 1): ToolsAgentDefinition<Input, Output> => {
    const { types: _types, ...base } = agentDefinition(`e2e-run-${name}-${RUN_KEY}`, major);

    return {
      ...base,
      input: {
        subject: { type: 'text' },
        secret: { type: 'text' },
        file: { type: 'document', required: false },
        turns: { type: 'conversation', required: false },
      },
      outputSchema: JSON.stringify({
        type: 'object',
        additionalProperties: false,
        required: ['category', 'note'],
        properties: { category: { type: 'string' }, note: { type: 'string' } },
      }),
      notStored: { input: ['secret'], output: ['note'] },
      content: {
        ...base.content,
        messageTemplate: 'Subject: {{subject}} ({{secret}})',
        descriptions: { category: 'The kind of ticket' },
      },
    };
  };

  const declare = async (name: string, major = 1) => {
    const definition = definitionOf(name, major);
    const registry = app.get(ToolsAgentRegistryService, { strict: false });
    registry.register(definition);
    await app.get(ToolsLoadAgentsService, { strict: false }).onApplicationBootstrap();

    return definition;
  };

  /** Adds a version to the major of the definition; `ACTIVE` retires the one that was active. */
  const addVersion = async (
    definition: ToolsAgentDefinition<unknown, unknown>,
    minor: number,
    status: 'ACTIVE' | 'DRAFT' = 'ACTIVE',
    changes: { model?: string; effort?: string; provider?: string } = {},
  ) => {
    const [major] = await rows(sql`
      SELECT m.id FROM tools_agent_major m JOIN tools_agent a ON a.id = m.agent_id
      WHERE a.code = ${definition.code} AND m.number = ${definition.major}
    `);
    if (status === 'ACTIVE') {
      await db.execute(sql`UPDATE tools_agent_version SET status = 'RETIRED'
        WHERE major_id = ${major.id} AND status = 'ACTIVE'`);
    }
    await db.execute(sql`
      INSERT INTO tools_agent_version (id, major_id, minor, status, provider, model, effort,
        max_tokens, system_prompt, message_template, descriptions, created_at, updated_at)
      SELECT ${randomUUID()}, major_id, ${minor}, ${status}, ${changes.provider ?? 'fake'},
        ${changes.model ?? `model-${minor}`}, ${changes.effort ?? 'low'}, max_tokens,
        system_prompt, message_template, descriptions, NOW(), NOW()
      FROM tools_agent_version WHERE major_id = ${major.id} AND minor = 0
    `);
  };

  const input = (more: Partial<Input> = {}): Input => ({
    subject: 'Broken',
    secret: 'secret-input',
    ...more,
  });

  const failureOf = async (promise: Promise<unknown>): Promise<ToolsAgentRunError> => {
    const error = await promise.then(
      () => null,
      (reason: unknown) => reason,
    );
    expect(error).toBeInstanceOf(ToolsAgentRunError);

    return error as ToolsAgentRunError;
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(TOOLS_AGENT_PROVIDERS)
      .useValue([provider])
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();
    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });
    runner = app.get<IToolsAgentRunner>(TOOLS_AGENT_RUNNER, { strict: false });
  }, 120_000);

  beforeEach(() => provider.reset());

  afterAll(async () => {
    if (db) await deleteRuns();
    if (db) await deleteAgents(db, `e2e-run-%-${RUN_KEY}`);
    await app?.close();
  });

  const deleteRuns = () =>
    db.execute(sql`
      DELETE FROM tools_agent_run WHERE version_id IN (
        SELECT v.id FROM tools_agent_version v JOIN tools_agent_major m ON m.id = v.major_id
        JOIN tools_agent a ON a.id = m.agent_id WHERE a.code LIKE ${`e2e-run-%-${RUN_KEY}`})
    `);

  describe('run', () => {
    it('renders the version, sends the schema with descriptions and returns the typed answer', async () => {
      const definition = await declare('basic');
      const content = Buffer.from('pdf-bytes');

      const result = await runner.run(
        definition,
        input({
          file: { mediaType: 'application/pdf', content, reference: 'doc-1' },
          turns: [
            { role: 'user', content: 'before' },
            { role: 'assistant', content: 'after' },
          ],
        }),
      );

      expect(result).toEqual({
        output: { category: 'BUG', note: 'secret-note' },
        model: 'fake-answered',
        version: { id: expect.any(String), number: '1.0' },
        runId: expect.any(String),
        usage: USAGE,
      });
      expect(provider.calls).toEqual([
        {
          model: 'fake-model',
          effort: 'low',
          maxTokens: 1000,
          system: definition.content.systemPrompt,
          history: [
            { role: 'user', content: 'before' },
            { role: 'assistant', content: 'after' },
          ],
          documents: [{ mediaType: 'application/pdf', content }],
          text: 'Subject: Broken (secret-input)',
          outputSchema: {
            type: 'object',
            additionalProperties: false,
            required: ['category', 'note'],
            properties: {
              category: { type: 'string', description: 'The kind of ticket' },
              note: { type: 'string' },
            },
          },
        },
      ]);
    });

    it('records one run without the fields not stored and with a reference for the document', async () => {
      const definition = await declare('record');

      const { runId, version } = await runner.run(
        definition,
        input({
          file: { mediaType: 'application/pdf', content: Buffer.from('pdf'), reference: 'doc-1' },
        }),
      );

      const runs = await runsOf(definition.code);
      expect(runs).toHaveLength(1);
      expect(runs[0]).toMatchObject({
        id: runId,
        version_id: version.id,
        model: 'fake-answered',
        status: 'COMPLETED',
        is_pinned: false,
        is_deferred: false,
        input_tokens: 100,
        output_tokens: 20,
        error: null,
        deferred_reference: null,
        erased_at: null,
      });
      expect(runs[0].input).toEqual({
        subject: 'Broken',
        file: { mediaType: 'application/pdf', reference: 'doc-1' },
      });
      expect(runs[0].output).toEqual({ category: 'BUG' });
      expect(runs[0].duration_ms).toEqual(expect.any(Number));
      expect(JSON.stringify(runs[0])).not.toContain('secret');
    });

    it('runs the version that is active now, of the major the code expects', async () => {
      const definition = await declare('active');
      const other = await declare('active', 2);
      await addVersion(other, 7);
      await runner.run(definition, input());

      await addVersion(definition, 4);
      const result = await runner.run(definition, input());

      expect(result.version.number).toBe('1.4');
      expect(provider.calls.map((call) => call.model)).toEqual(['fake-model', 'model-4']);
    });

    it('runs a pinned version, retired or active', async () => {
      const definition = await declare('pinned');
      await addVersion(definition, 4);

      const result = await runner.run(definition, input(), { pinnedMinor: 0 });

      expect(result.version.number).toBe('1.0');
      expect((await runsOf(definition.code))[0]).toMatchObject({ is_pinned: true, minor: 0 });
    });

    it.each([
      ['that does not exist', 9],
      ['that is a draft', 2],
    ])('refuses a pinned version %s, naming it, without a call', async (_label, minor) => {
      const definition = await declare(`refused-${minor}`);
      await addVersion(definition, 2, 'DRAFT');

      const error = await failureOf(runner.run(definition, input(), { pinnedMinor: minor }));

      expect(error.code).toBe('VERSION_NOT_FOUND');
      expect(error.message).toContain(`1.${minor}`);
      expect(provider.calls).toEqual([]);
      expect(await runsOf(definition.code)).toEqual([]);
    });

    it('refuses an input that does not follow the definition, without a call', async () => {
      const definition = await declare('input');

      const error = await failureOf(runner.run(definition, { subject: 'a' } as Input));

      expect(error.code).toBe('INVALID_INPUT');
      expect(error.message).toContain('"secret"');
      expect(provider.calls).toEqual([]);
    });

    it.each([
      ['documents', 'documents', 'run'],
      ['streaming', 'streaming', 'stream'],
      ['deferred', 'deferred', 'submit'],
      ['effortLevels', 'effort "low"', 'run'],
    ] as const)(
      'fails when the adapter lacks %s, naming it, without a call',
      async (capability, name, operation) => {
        const definition = await declare(`lacks-${capability}`);
        Object.assign(provider.capabilities, {
          [capability]: capability === 'effortLevels' ? ['high'] : false,
        });
        const value = input({
          file: { mediaType: 'application/pdf', content: Buffer.from('x') },
        });

        const call =
          operation === 'stream'
            ? drain(runner.stream(definition, value))
            : runner[operation](definition, value);
        const error = await failureOf(call);

        expect(error.code).toBe('UNSUPPORTED');
        expect(error.message).toContain(name);
        expect(provider.calls).toEqual([]);
        expect(await runsOf(definition.code)).toEqual([]);
      },
    );

    it('fails when the version names a provider without an adapter', async () => {
      const definition = await declare('no-adapter');
      await addVersion(definition, 1, 'ACTIVE', { provider: 'gone' });

      const error = await failureOf(runner.run(definition, input()));

      expect(error.code).toBe('PROVIDER_UNAVAILABLE');
      expect(error.message).toContain('gone');
    });

    it('fails an answer with another type, naming the path, and keeps its tokens', async () => {
      const definition = await declare('invalid');
      provider.answer = { ...provider.answer, text: '{"category":31337,"note":"x"}' };

      const error = await failureOf(runner.run(definition, input()));

      expect(error).toMatchObject({ code: 'INVALID_ANSWER', isRetryable: false, usage: USAGE });
      expect(error.message).toContain('"category"');
      expect(error.message).not.toContain('31337');
      const [run] = await runsOf(definition.code);
      expect(run).toMatchObject({
        status: 'FAILED',
        output: null,
        model: 'fake-answered',
        input_tokens: 100,
        output_tokens: 20,
        error: error.message,
      });
    });

    it('records the tokens of a failure of the provider', async () => {
      const definition = await declare('refusal');
      provider.failure = new ToolsAgentRunError('REFUSAL', 'The model refused', {
        usage: USAGE,
        model: 'fake-answered',
      });

      const error = await failureOf(runner.run(definition, input()));

      expect(error.code).toBe('REFUSAL');
      expect((await runsOf(definition.code))[0]).toMatchObject({
        status: 'FAILED',
        model: 'fake-answered',
        input_tokens: 100,
        error: 'The model refused',
      });
    });

    it('turns an unknown failure of an adapter into one without its text', async () => {
      const definition = await declare('unknown-failure');
      provider.failure = new TypeError('secret-input echoed');

      const error = await failureOf(runner.run(definition, input()));

      expect(error.code).toBe('PROVIDER_FAILED');
      expect(error.message).not.toContain('secret-input');
    });

    it('throws with the usage when the record of a good answer cannot be written', async () => {
      const definition = await declare('unrecorded');
      // Longer than the column of the model, so the insert fails.
      provider.answer = { ...provider.answer, model: 'm'.repeat(200) };

      const error = await failureOf(runner.run(definition, input()));

      expect(error).toMatchObject({ code: 'RECORD_FAILED', isRetryable: true, usage: USAGE });
      expect(error.message).not.toContain('secret');
    });
  });

  describe('stream', () => {
    it('yields the text as it is written and records the run before completing', async () => {
      const definition = await declare('stream');
      const events = [];
      let recordedAtComplete = 0;

      for await (const event of runner.stream(definition, input())) {
        events.push(event);
        if (event.type === 'complete') recordedAtComplete = (await runsOf(definition.code)).length;
      }

      expect(events.map((event) => event.type)).toEqual(['text-delta', 'text-delta', 'complete']);
      expect(events.flatMap((e) => (e.type === 'text-delta' ? [e.text] : [])).join('')).toBe(
        ANSWER,
      );
      expect(events.at(-1)).toMatchObject({
        result: { output: { category: 'BUG' }, usage: USAGE },
      });
      expect(recordedAtComplete).toBe(1);
    });

    it('records a failed run with the tokens reported so far when the consumer stops', async () => {
      const definition = await declare('aborted');

      for await (const _event of runner.stream(definition, input())) break;

      const runs = await runsOf(definition.code);
      expect(runs).toHaveLength(1);
      expect(runs[0]).toMatchObject({
        status: 'FAILED',
        output: null,
        input_tokens: 100,
        output_tokens: 1,
      });
      expect(runs[0].error).toContain('stopped');
    });

    it('records a stream that breaks', async () => {
      const definition = await declare('broken-stream');
      provider.failure = new ToolsAgentRunError('PROVIDER_FAILED', 'The call broke', {
        usage: USAGE,
      });

      const error = await failureOf(drain(runner.stream(definition, input())));

      expect(error.code).toBe('PROVIDER_FAILED');
      expect(await runsOf(definition.code)).toEqual([
        expect.objectContaining({ status: 'FAILED', input_tokens: 100, error: 'The call broke' }),
      ]);
    });
  });

  describe('submit and collect', () => {
    const answered = (text = ANSWER): ToolsAgentProviderDeferredResult => ({
      status: 'ANSWERED',
      answer: { text, model: 'fake-answered', usage: USAGE },
    });

    it('leaves a pending run and collects it with the version that started it', async () => {
      const definition = await declare('deferred');
      const { reference, runId, version } = await runner.submit(definition, input());
      expect(version.number).toBe('1.0');
      expect((await runsOf(definition.code))[0]).toMatchObject({
        id: runId,
        status: 'PENDING',
        is_deferred: true,
        deferred_reference: reference,
        duration_ms: null,
        output: null,
      });
      await expect(runner.collect(definition, reference)).resolves.toEqual({ status: 'PENDING' });

      await addVersion(definition, 1);
      provider.deferred = answered();
      const result = await runner.collect(definition, reference);

      expect(result).toMatchObject({
        status: 'COMPLETED',
        runId,
        version: { number: '1.0' },
        output: { category: 'BUG' },
        usage: USAGE,
      });
      expect((await runsOf(definition.code))[0]).toMatchObject({
        status: 'COMPLETED',
        minor: 0,
        output: { category: 'BUG' },
        input_tokens: 100,
        duration_ms: null,
      });
    });

    it('does not change a finished run when it is collected again', async () => {
      const definition = await declare('twice');
      const { reference } = await runner.submit(definition, input());
      provider.deferred = answered();
      await runner.collect(definition, reference);
      const before = await runsOf(definition.code);

      provider.deferred = answered('{"category":"OTHER","note":"x"}');
      await runner.collect(definition, reference);

      expect(await runsOf(definition.code)).toEqual(before);
    });

    it('records a deferred call that ended without an answer', async () => {
      const definition = await declare('expired');
      const { reference } = await runner.submit(definition, input());
      provider.deferred = {
        status: 'FAILED',
        error: new ToolsAgentRunError('DEFERRED_ENDED', 'The batch expired'),
      };

      const error = await failureOf(runner.collect(definition, reference));

      expect(error.code).toBe('DEFERRED_ENDED');
      expect((await runsOf(definition.code))[0]).toMatchObject({
        status: 'FAILED',
        error: 'The batch expired',
      });
    });

    it('keeps the run pending when the result cannot be asked', async () => {
      const definition = await declare('poll');
      const { reference } = await runner.submit(definition, input());
      provider.failure = new ToolsAgentRunError('PROVIDER_FAILED', 'No answer');

      await failureOf(runner.collect(definition, reference));

      expect((await runsOf(definition.code))[0]).toMatchObject({ status: 'PENDING', error: null });
    });

    it('refuses a reference no run of the agent holds', async () => {
      const definition = await declare('unknown-ref');
      const other = await declare('unknown-ref-other');
      const { reference } = await runner.submit(other, input());

      for (const unknown of ['batch-from-before', reference]) {
        const error = await failureOf(runner.collect(definition, unknown));
        expect(error).toMatchObject({ code: 'UNKNOWN_REFERENCE', isRetryable: true });
      }
    });

    it('records a submit that fails', async () => {
      const definition = await declare('submit-fails');
      provider.failure = new ToolsAgentRunError('REJECTED_CREDENTIAL', 'Rejected');

      await failureOf(runner.submit(definition, input()));

      expect(await runsOf(definition.code)).toEqual([
        expect.objectContaining({ status: 'FAILED', is_deferred: true, error: 'Rejected' }),
      ]);
    });
  });

  describe('eraseRuns', () => {
    const fileOf = (reference: string) => ({
      mediaType: 'application/pdf',
      content: Buffer.from('pdf'),
      reference,
    });

    const fill = async (name: string) => {
      const definition = await declare(name);
      const reference = randomUUID();
      const { runId } = await runner.run(definition, input({ file: fileOf(reference) }));
      const [major] = await rows(sql`
        SELECT v.major_id AS id FROM tools_agent_run r
        JOIN tools_agent_version v ON v.id = r.version_id WHERE r.id = ${runId}
      `);
      await db.execute(sql`UPDATE tools_agent_run SET final_values = '{"category":"X"}',
        error = 'old' WHERE id = ${runId}`);
      await db.execute(sql`INSERT INTO tools_agent_correction
        (id, run_id, field_path, answered_value, final_value, status, created_at)
        VALUES (${randomUUID()}, ${runId}, 'category', '"BUG"', '"X"', 'PENDING', NOW())`);
      await db.execute(sql`INSERT INTO tools_agent_case
        (id, major_id, name, input, expected_values, run_id, created_at)
        VALUES (${randomUUID()}, ${major.id}, 'case', '{}', '{}', ${runId}, NOW())`);

      return { definition, reference, runId };
    };

    const derivedOf = async (runId: string) => [
      (await rows(sql`SELECT 1 FROM tools_agent_correction WHERE run_id = ${runId}`)).length,
      (await rows(sql`SELECT 1 FROM tools_agent_case WHERE run_id = ${runId}`)).length,
    ];

    it('removes the content, the corrections and the cases, and keeps the figures', async () => {
      const { definition, reference, runId } = await fill('erase');
      const other = await runner.run(definition, input({ file: fileOf(randomUUID()) }));

      await db.transaction((transaction) => runner.eraseRuns(reference, { transaction }));

      const [erased, kept] = await runsOf(definition.code);
      expect(erased).toMatchObject({
        input: null,
        output: null,
        final_values: null,
        error: null,
        deferred_reference: null,
        status: 'COMPLETED',
        input_tokens: 100,
        output_tokens: 20,
      });
      expect(erased.erased_at).not.toBeNull();
      expect(erased.duration_ms).toEqual(expect.any(Number));
      expect(await derivedOf(runId)).toEqual([0, 0]);
      expect(kept).toMatchObject({ id: other.runId, erased_at: null, output: { category: 'BUG' } });
    });

    it('removes the content of a failed run and of another agent that read the document', async () => {
      const { definition, reference } = await fill('erase-failed');
      const other = await declare('erase-other-agent');
      await runner.run(other, input({ file: fileOf(reference) }));
      provider.failure = new ToolsAgentRunError('INVALID_ANSWER', 'Bad answer');
      await failureOf(runner.run(definition, input({ file: fileOf(reference) })));

      await db.transaction((transaction) => runner.eraseRuns(reference, { transaction }));

      const runs = [...(await runsOf(definition.code)), ...(await runsOf(other.code))];
      expect(runs.map(({ status }) => status)).toEqual(['COMPLETED', 'FAILED', 'COMPLETED']);
      for (const run of runs) {
        expect(run).toMatchObject({ input: null, output: null, error: null });
        expect(run.erased_at).not.toBeNull();
      }
    });

    it('removes the cases that take the document but come from no run', async () => {
      const definition = await declare('erase-loaded-case');
      const [major] = await rows(sql`
        SELECT m.id FROM tools_agent_major m JOIN tools_agent a ON a.id = m.agent_id
        WHERE a.code = ${definition.code}
      `);
      const [gone, kept] = [randomUUID(), randomUUID()];
      const [goneCase, keptCase] = [randomUUID(), randomUUID()];
      for (const [id, reference] of [
        [goneCase, gone],
        [keptCase, kept],
      ]) {
        const stored = JSON.stringify({ file: { mediaType: 'application/pdf', reference } });
        await db.execute(sql`INSERT INTO tools_agent_case
          (id, major_id, name, input, expected_values, created_at)
          VALUES (${id}, ${major.id}, 'loaded', ${stored}, '{}', NOW())`);
      }

      // No run ever read the document.
      await db.transaction((transaction) => runner.eraseRuns(gone, { transaction }));

      const left = await rows(
        sql`SELECT id FROM tools_agent_case WHERE id IN (${goneCase}, ${keptCase})`,
      );
      expect(left).toEqual([{ id: keptCase }]);
    });

    // PostgreSQL finds a row by any of these forms of its uuid, so the consumer may pass any.
    it.each([
      ['uppercase', (id: string) => id.toUpperCase()],
      ['without hyphens', (id: string) => id.replaceAll('-', '')],
      ['in braces', (id: string) => `{${id}}`],
    ])('finds the document by its uuid %s', async (form, write) => {
      const { definition, reference, runId } = await fill(`erase-${form.replaceAll(' ', '-')}`);

      await db.transaction((transaction) => runner.eraseRuns(write(reference), { transaction }));

      expect((await runsOf(definition.code))[0]).toMatchObject({ input: null, output: null });
      expect(await derivedOf(runId)).toEqual([0, 0]);
    });

    it('leaves everything as it was when the transaction of the consumer fails', async () => {
      const { definition, reference, runId } = await fill('erase-rollback');

      await expect(
        db.transaction(async (transaction) => {
          await runner.eraseRuns(reference, { transaction });
          throw new Error('consumer failed');
        }),
      ).rejects.toThrow('consumer failed');

      expect((await runsOf(definition.code))[0]).toMatchObject({
        erased_at: null,
        output: { category: 'BUG' },
      });
      expect(await derivedOf(runId)).toEqual([1, 1]);
    });

    it('gives no content back to an erased pending run whose answer arrives', async () => {
      const definition = await declare('erase-pending');
      const documentReference = randomUUID();
      const { reference } = await runner.submit(
        definition,
        input({ file: fileOf(documentReference) }),
      );
      // The erasure commits while the answer is on its way.
      provider.deferred = {
        status: 'ANSWERED',
        answer: { text: ANSWER, model: 'fake-answered', usage: USAGE },
      };
      const collect = provider.collect.bind(provider);
      provider.collect = async () => {
        await db.transaction((transaction) => runner.eraseRuns(documentReference, { transaction }));
        return collect();
      };

      await runner.collect(definition, reference);
      provider.collect = collect;

      expect((await runsOf(definition.code))[0]).toMatchObject({
        status: 'COMPLETED',
        input: null,
        output: null,
        deferred_reference: null,
        input_tokens: 100,
      });
      const error = await failureOf(runner.collect(definition, reference));
      expect(error.code).toBe('UNKNOWN_REFERENCE');
    });
  });

  describe('secret values of an answer', () => {
    const SECRET = 'sentinel-secret';
    const ANSWERED = { category: SECRET, note: 'n' };

    const declareSecret = async (
      name: string,
      removeSecrets: (output: Output) => Output | Promise<Output> = async (output) => ({
        ...output,
        category: 'removed',
      }),
    ) => {
      const definition = definitionOf(name);
      app.get(ToolsAgentRegistryService, { strict: false }).register(definition, { removeSecrets });
      await app.get(ToolsLoadAgentsService, { strict: false }).onApplicationBootstrap();
      provider.answer = { text: JSON.stringify(ANSWERED), model: 'fake-answered', usage: USAGE };

      return definition;
    };

    const failingRemoval = () => {
      throw new Error(SECRET);
    };

    it('returns the whole answer of a run and records it without them', async () => {
      const definition = await declareSecret('secret-run');

      const { output } = await runner.run(definition, input());

      expect(output).toEqual(ANSWERED);
      const [run] = await runsOf(definition.code);
      expect(run.output).toEqual({ category: 'removed' });
      expect(JSON.stringify(run)).not.toContain(SECRET);
    });

    it('records a streamed and a collected answer without them', async () => {
      const definition = await declareSecret('secret-other');

      for await (const _event of runner.stream(definition, input())) void _event;
      const { reference } = await runner.submit(definition, input());
      provider.deferred = { status: 'ANSWERED', answer: provider.answer };
      const collected = await runner.collect(definition, reference);

      expect(collected).toMatchObject({ output: ANSWERED });
      const runs = await runsOf(definition.code);
      expect(runs.map((run) => run.output)).toEqual([
        { category: 'removed' },
        { category: 'removed' },
      ]);
      expect(JSON.stringify(runs)).not.toContain(SECRET);
    });

    it('writes no answer and quotes no message when they cannot be removed', async () => {
      const definition = await declareSecret('secret-fails', failingRemoval);

      const ran = await failureOf(runner.run(definition, input()));
      const { reference } = await runner.submit(definition, input());
      provider.deferred = { status: 'ANSWERED', answer: provider.answer };
      const collected = await failureOf(runner.collect(definition, reference));

      for (const error of [ran, collected]) {
        expect(error).toMatchObject({ code: 'RECORD_FAILED', usage: USAGE });
        expect(error.message).not.toContain(SECRET);
      }
      const runs = await runsOf(definition.code);
      expect(runs.map((run) => [run.status, run.output])).toEqual([['PENDING', null]]);
    });
  });
});

async function drain(stream: AsyncIterable<unknown>): Promise<void> {
  for await (const _event of stream);
}
