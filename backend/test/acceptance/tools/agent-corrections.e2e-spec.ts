/**
 * E2E — final values, correction review and test cases (change `add-agent-manager`, tasks 6.3 and
 * 6.4).
 *
 * Boots the real `AppModule` with a fake agent provider, so no call leaves the machine.
 */
import {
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
import type { INestApplication } from '@nestjs/common';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import {
  agentDefinition,
  bootAgentApp,
  deleteAgents,
  FAKE_USAGE,
  FakeAgentProvider,
} from './agent.fixture.js';

const RUN_KEY = randomUUID().slice(0, 8);
const REVIEWER_ID = randomUUID();
const OUTSIDER_ID = randomUUID();
const ANSWER = { date: '2026-05-03', costCenter: 'A', total: 1210 };

interface Input {
  subject: string;
  secret?: string;
  file?: { mediaType: string; content: Buffer; reference?: string };
}
type Output = typeof ANSWER;

describe('tools agent corrections and cases (e2e)', () => {
  const provider = new FakeAgentProvider();
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let runner: IToolsAgentRunner;
  let tokens: Map<string, string>;
  let close: () => Promise<void>;

  const rows = async (query: ReturnType<typeof sql>) =>
    (await db.execute<Record<string, any>>(query)).rows;

  const definitionOf = (
    name: string,
    notStored: string[] = [],
  ): ToolsAgentDefinition<Input, Output> => {
    const { types: _types, ...base } = agentDefinition(`e2e-corr-${name}-${RUN_KEY}`);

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
        required: ['date', 'costCenter', 'total'],
        properties: {
          date: { type: 'string' },
          costCenter: { type: 'string' },
          total: { type: 'number' },
        },
      }),
      comparators: {
        fields: {
          date: { compare: 'date' },
          costCenter: { compare: 'exact' },
          total: { compare: 'number', tolerance: 0 },
        },
        listKeys: {},
      },
      notStored: { input: notStored, output: [] },
      content: { ...base.content, messageTemplate: '{{subject}}', descriptions: {} },
    };
  };

  const declare = async (
    name: string,
    notStored: string[] = [],
    options?: ToolsAgentRegistrationOptions<Input>,
  ) => {
    const definition = definitionOf(name, notStored);
    app.get(ToolsAgentRegistryService, { strict: false }).register(definition, options);
    await app.get(ToolsLoadAgentsService, { strict: false }).onApplicationBootstrap();

    return definition;
  };

  const runOf = async (
    definition: ToolsAgentDefinition<Input, Output>,
    input: Input = { subject: 'Invoice' },
  ) => {
    provider.answer = { text: JSON.stringify(ANSWER), model: 'fake-answered', usage: FAKE_USAGE };
    return (await runner.run(definition, input)).runId;
  };

  const correctionsOf = (runId: string) =>
    rows(sql`SELECT * FROM tools_agent_correction WHERE run_id = ${runId} ORDER BY row_id`);

  const casesOf = (code: string) =>
    rows(sql`
      SELECT c.* FROM tools_agent_case c
      JOIN tools_agent_major m ON m.id = c.major_id
      JOIN tools_agent a ON a.id = m.agent_id
      WHERE a.code = ${code} ORDER BY c.row_id
    `);

  const graphql = (accountId: string, query: string, variables: object) =>
    request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${tokens.get(accountId)}`)
      .send({ query, variables });

  const review = (id: string, status: string, accountId = REVIEWER_ID) =>
    graphql(
      accountId,
      `
        mutation ($payload: ToolsReviewAgentCorrectionInput!) {
          toolsReviewAgentCorrection(payload: $payload)
        }
      `,
      { payload: { id, status } },
    );

  const load = (content: string, accountId = REVIEWER_ID) =>
    graphql(
      accountId,
      `
        mutation ($payload: ToolsLoadAgentCaseInput!) {
          toolsLoadAgentCase(payload: $payload)
        }
      `,
      { payload: { content } },
    );

  const codeOf = async (promise: Promise<unknown>) => {
    const error = await promise.then(
      () => null,
      (reason: unknown) => reason,
    );
    expect(error).toBeInstanceOf(ToolsAgentRunError);
    return error as ToolsAgentRunError;
  };

  /** A run whose date and cost centre were corrected, with its two pending differences by path. */
  const corrected = async (definition: ToolsAgentDefinition<Input, Output>, input?: Input) => {
    const runId = await runOf(definition, input);
    await runner.recordFinal(definition, runId, {
      date: '2026-03-05',
      costCenter: 'B',
      total: 1210,
    });
    const ids = Object.fromEntries(
      (await correctionsOf(runId)).map((row) => [row.field_path, row.id as string]),
    );

    return { runId, date: ids.date, costCenter: ids.costCenter };
  };

  beforeAll(async () => {
    ({ app, db, tokens, close } = await bootAgentApp([provider], {
      [REVIEWER_ID]: ['tools.agentCorrection.review', 'tools.agentCase.load'],
      [OUTSIDER_ID]: ['tools.agentCorrection.get'],
    }));
    runner = app.get<IToolsAgentRunner>(TOOLS_AGENT_RUNNER, { strict: false });
  });

  afterAll(async () => {
    await deleteAgents(db, `e2e-corr-%${RUN_KEY}`);
    await close();
  });

  describe('final values', () => {
    it('leaves one pending difference per differing field, replaced by a second call', async () => {
      const definition = await declare('final');
      const runId = await runOf(definition);

      // Another format of the same date is not a difference, and `total` was not sent.
      await runner.recordFinal(definition, runId, { date: '05/03/2026', costCenter: 'B' });
      expect(await correctionsOf(runId)).toEqual([
        expect.objectContaining({ field_path: 'date', status: 'PENDING' }),
        expect.objectContaining({
          field_path: 'costCenter',
          answered_value: 'A',
          final_value: 'B',
        }),
      ]);

      await runner.recordFinal(definition, runId, { date: '2026-05-03', total: 99 });
      expect(await correctionsOf(runId)).toEqual([
        expect.objectContaining({ field_path: 'total', answered_value: 1210, final_value: 99 }),
      ]);
      const [run] = await rows(sql`SELECT final_values FROM tools_agent_run WHERE id = ${runId}`);
      expect(run.final_values).toEqual({ date: '2026-05-03', total: 99 });
    });

    it('refuses a value outside the output shape, naming it, and writes nothing', async () => {
      const definition = await declare('shape');
      const runId = await runOf(definition);

      const error = await codeOf(
        runner.recordFinal(definition, runId, { nope: 'secret-value' } as never),
      );

      expect(error.code).toBe('INVALID_VALUES');
      expect(error.message).toContain('"nope"');
      expect(error.message).not.toContain('secret-value');
      expect(await correctionsOf(runId)).toEqual([]);
    });

    it('refuses a run of another agent, an unknown one and one without answer', async () => {
      const definition = await declare('unknown');
      const other = await declare('other');
      const runId = await runOf(definition);
      provider.failure = new Error('down');
      await codeOf(runner.run(definition, { subject: 'x' }));
      provider.failure = null;
      const [failed] = await rows(sql`
        SELECT r.id FROM tools_agent_run r WHERE r.status = 'FAILED' ORDER BY r.row_id DESC LIMIT 1
      `);

      expect((await codeOf(runner.recordFinal(other, runId, {}))).code).toBe('UNKNOWN_RUN');
      expect((await codeOf(runner.recordFinal(definition, randomUUID(), {}))).code).toBe(
        'UNKNOWN_RUN',
      );
      expect((await codeOf(runner.recordFinal(definition, failed.id, {}))).code).toBe(
        'RUN_NOT_COMPLETED',
      );
    });

    it('never puts content back into an erased run', async () => {
      const definition = await declare('erased');
      const reference = randomUUID();
      const runId = await runOf(definition, {
        subject: 'Invoice',
        file: { mediaType: 'application/pdf', content: Buffer.from('pdf'), reference },
      });
      await db.transaction((transaction) => runner.eraseRuns(reference, { transaction }));

      await runner.recordFinal(definition, runId, { costCenter: 'B' });

      const [run] = await rows(sql`SELECT final_values FROM tools_agent_run WHERE id = ${runId}`);
      expect(run.final_values).toBeNull();
      expect(await correctionsOf(runId)).toEqual([]);
    });
  });

  describe('review', () => {
    it('creates one case from the confirmed errors, without the discarded field', async () => {
      const definition = await declare('case');
      const file = {
        mediaType: 'application/pdf',
        content: Buffer.from('pdf-bytes'),
        reference: 'doc-1',
      };
      const { runId, date, costCenter } = await corrected(definition, {
        subject: 'Invoice',
        file,
      });

      expect((await review(date, 'AGENT_ERROR')).body.data.toolsReviewAgentCorrection).toBe(true);
      expect(await casesOf(definition.code)).toEqual([]);
      expect((await review(costCenter, 'DISCARDED')).body.errors).toBeUndefined();

      expect(await casesOf(definition.code)).toEqual([
        expect.objectContaining({
          run_id: runId,
          input: {
            subject: 'Invoice',
            file: { mediaType: 'application/pdf', reference: 'doc-1' },
          },
          starting_data: null,
          expected_values: { date: '2026-03-05', total: 1210 },
        }),
      ]);
      // The case settles the classification, and no later final values change it.
      const again = await review(costCenter, 'AGENT_ERROR');
      expect(again.body.errors[0].extensions.originalError.statusCode).toBe(409);
      expect((await codeOf(runner.recordFinal(definition, runId, {}))).code).toBe(
        'RUN_ALREADY_REVIEWED',
      );
      expect(await correctionsOf(runId)).toHaveLength(2);
    });

    it('creates no case when every difference is discarded', async () => {
      const definition = await declare('discarded');
      const { date, costCenter } = await corrected(definition);

      await review(date, 'DISCARDED');
      await review(costCenter, 'DISCARDED');

      expect(await casesOf(definition.code)).toEqual([]);
    });

    it('creates exactly one case when the last two are classified at once', async () => {
      const definition = await declare('race');

      for (let round = 0; round < 5; round++) {
        const { date, costCenter } = await corrected(definition);
        const answers = await Promise.all([
          review(date, 'AGENT_ERROR'),
          review(costCenter, 'AGENT_ERROR'),
        ]);

        expect(answers.map((answer) => answer.body.errors)).toEqual([undefined, undefined]);
        expect(await casesOf(definition.code)).toHaveLength(round + 1);
      }
    });

    it('creates no case from a run with a field that is not stored', async () => {
      const definition = await declare('private', ['secret']);
      const { date, costCenter } = await corrected(definition, { subject: 's', secret: 'hidden' });

      await review(date, 'AGENT_ERROR');
      await review(costCenter, 'AGENT_ERROR');

      expect(await casesOf(definition.code)).toEqual([]);
    });

    it('creates no case when a document of the run has no reference to read it again', async () => {
      const definition = await declare('noref');
      const file = { mediaType: 'application/pdf', content: Buffer.from('x') };
      const { date, costCenter } = await corrected(definition, { subject: 's', file });

      await review(date, 'AGENT_ERROR');
      await review(costCenter, 'AGENT_ERROR');

      expect(await casesOf(definition.code)).toEqual([]);
    });

    it('needs its permission', async () => {
      const definition = await declare('forbidden');
      const { date } = await corrected(definition);

      const answer = await review(date, 'AGENT_ERROR', OUTSIDER_ID);

      expect(answer.body.errors[0].extensions.originalError.statusCode).toBe(403);
    });
  });

  describe('cases made by a consumer', () => {
    it('stores an input with its documents as references, or the starting data', async () => {
      const definition = await declare('port', [], { prepareInput: async () => ({ subject: '' }) });

      const id = await runner.createCase(definition, {
        name: 'Fixed',
        input: {
          subject: 'S',
          file: { mediaType: 'application/pdf', content: Buffer.from('x'), reference: 'doc-2' },
        },
        expectedValues: { total: 3 },
      });
      await runner.createCase(definition, {
        name: 'Prepared',
        startingData: { question: 'why' },
        expectedValues: { costCenter: 'A' },
      });

      expect(await casesOf(definition.code)).toEqual([
        expect.objectContaining({
          id,
          run_id: null,
          input: { subject: 'S', file: { mediaType: 'application/pdf', reference: 'doc-2' } },
          expected_values: { total: 3 },
        }),
        expect.objectContaining({ input: null, starting_data: { question: 'why' } }),
      ]);
    });

    it('refuses what the agent cannot run or check, naming the field', async () => {
      const definition = await declare('refused', ['secret']);
      const make = (testCase: object) =>
        codeOf(runner.createCase(definition, { name: 'x', ...testCase } as never));

      const unknown = await make({ input: { subject: 'S' }, expectedValues: { nope: 1 } });
      const secret = await make({
        input: { subject: 'S', secret: 'hidden-value' },
        expectedValues: { total: 1 },
      });
      const starting = await make({ startingData: {}, expectedValues: { total: 1 } });
      const incomplete = await make({ input: {}, expectedValues: { total: 1 } });
      const nothing = await make({ input: { subject: 'S' }, expectedValues: {} });
      const both = await make({
        input: { subject: 'S' },
        startingData: {},
        expectedValues: { total: 1 },
      });

      expect(unknown.message).toContain('"nope"');
      expect(secret.message).toContain('"secret"');
      expect(secret.message).not.toContain('hidden-value');
      expect(starting.message).toContain('prepareInput');
      expect(incomplete.message).toContain('"subject"');
      expect(nothing.code).toBe('INVALID_VALUES');
      expect(both.code).toBe('INVALID_VALUES');
      expect(await casesOf(definition.code)).toEqual([]);
    });
  });

  describe('loading a file', () => {
    const fileOf = (code: string, cases: string) =>
      `code: ${code}\nboundedContext: e2e\nmajor: 1\ncases:\n${cases}`;
    const good = (name: string) =>
      `  - name: ${name}\n    input: { subject: S }\n    expectedValues: { total: 1 }\n`;

    it('loads every case of the file', async () => {
      const definition = await declare('load');

      const answer = await load(fileOf(definition.code, good('one') + good('two')));

      expect(answer.body.data.toolsLoadAgentCase).toBe(true);
      expect((await casesOf(definition.code)).map((row) => row.name)).toEqual(['one', 'two']);
    });

    it('loads nothing when one case is wrong, naming the case and the field', async () => {
      const definition = await declare('load-bad');
      const bad =
        '  - name: second\n    input: { subject: S }\n    expectedValues: { nope: secret-value }\n';

      const answer = await load(fileOf(definition.code, good('first') + bad));

      const { message } = answer.body.errors[0];
      expect(message).toContain('case 2 "second"');
      expect(message).toContain('"nope"');
      expect(message).not.toContain('secret-value');
      expect(await casesOf(definition.code)).toEqual([]);
    });

    it('refuses a file of an unknown agent, an unsafe file and a caller without permission', async () => {
      const definition = await declare('load-refused');
      const messageOf = async (content: string) =>
        (await load(content)).body.errors[0].message as string;

      expect(await messageOf(fileOf('nobody', good('one')))).toContain('nobody');
      expect(
        await messageOf(fileOf(definition.code, `  - &a ${good('x').trim()}\n  - *a\n`)),
      ).toContain('YAML');
      expect(
        await messageOf(fileOf(definition.code, good('one')) + `#${'x'.repeat(70_000)}`),
      ).toContain('larger');
      const answer = await load(fileOf(definition.code, good('one')), OUTSIDER_ID);
      expect(answer.body.errors[0].extensions.originalError.statusCode).toBe(403);
      expect(await casesOf(definition.code)).toEqual([]);
    });
  });

  describe('secret values of an answer', () => {
    const SECRET = 'sentinel-secret';
    const removal = { fails: false };
    const options: ToolsAgentRegistrationOptions<Input> = {
      removeSecrets: (output) => {
        if (removal.fails) throw new Error(SECRET);
        const { costCenter: _secret, ...rest } = output as Partial<Output>;
        return rest;
      },
    };

    const secretRun = async (definition: ToolsAgentDefinition<Input, Output>) => {
      provider.answer = {
        text: JSON.stringify({ ...ANSWER, costCenter: SECRET }),
        model: 'fake-answered',
        usage: FAKE_USAGE,
      };
      return (await runner.run(definition, { subject: 'Invoice' })).runId;
    };

    const persistedOf = async (code: string, runId: string) =>
      JSON.stringify([
        await rows(sql`SELECT * FROM tools_agent_run WHERE id = ${runId}`),
        await correctionsOf(runId),
        await casesOf(code),
      ]);

    afterEach(() => {
      removal.fails = false;
    });

    it('neither stores nor compares them in the final values and the case made from them', async () => {
      const definition = await declare('secret-final', [], options);
      const runId = await secretRun(definition);

      await runner.recordFinal(definition, runId, {
        date: '2026-03-05',
        costCenter: `${SECRET}-final`,
        total: 1210,
      });
      const corrections = await correctionsOf(runId);
      expect(corrections.map((row) => row.field_path)).toEqual(['date']);
      expect((await review(corrections[0].id, 'AGENT_ERROR')).body.errors).toBeUndefined();

      const [testCase] = await casesOf(definition.code);
      expect(testCase.expected_values).toEqual({ date: '2026-03-05', total: 1210 });
      expect(await persistedOf(definition.code, runId)).not.toContain(SECRET);
    });

    it('stores none in a case written by code or loaded from a file', async () => {
      const definition = await declare('secret-case', [], options);
      const expectedValues = { costCenter: SECRET, total: 1210 };

      await runner.createCase(definition, {
        name: 'by-code',
        input: { subject: 's' },
        expectedValues,
      });
      const loaded = await load(
        JSON.stringify({
          code: definition.code,
          boundedContext: definition.boundedContext,
          major: 1,
          cases: [{ name: 'from-file', input: { subject: 's' }, expectedValues }],
        }),
      );

      expect(loaded.body.errors).toBeUndefined();
      expect((await casesOf(definition.code)).map((row) => row.expected_values)).toEqual([
        { total: 1210 },
        { total: 1210 },
      ]);
    });

    it('writes nothing and quotes no message when they cannot be removed', async () => {
      const definition = await declare('secret-broken', [], options);
      const runId = await secretRun(definition);
      removal.fails = true;

      const recorded = await codeOf(runner.recordFinal(definition, runId, { costCenter: SECRET }));
      const created = await codeOf(
        runner.createCase(definition, {
          name: 'n',
          input: { subject: 's' },
          expectedValues: { costCenter: SECRET },
        }),
      );

      for (const error of [recorded, created]) {
        expect(error.code).toBe('RECORD_FAILED');
        expect(error.message).not.toContain(SECRET);
      }
      const [run] = await rows(sql`SELECT final_values FROM tools_agent_run WHERE id = ${runId}`);
      expect(run.final_values).toBeNull();
      expect(await correctionsOf(runId)).toEqual([]);
      expect(await casesOf(definition.code)).toEqual([]);
    });
  });
});
