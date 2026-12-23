/**
 * E2E — the assistant as the versioned agent `tools/assistant` (change `add-agent-manager`, tasks
 * 8.2 and 8.4).
 *
 * Boots the real `AppModule`, with the real model adapter, runner and battery. Only the agent
 * provider is faked, under the name version `1.0` asks for, so no call leaves the machine, and
 * `MANUAL_ASSETS_DIR` points at a one-section manual.
 */
import type {
  ToolsAgentProviderAnswer,
  ToolsAgentProviderRequest,
} from '@app/tools/agent/domain/index.js';
import { ToolsKeyValueConfigService } from '@app/tools/key-value/shared/services/index.js';
import { MANUAL_ASSETS_DIR } from '@aurora/modules/manual/infrastructure/index.js';
import type { INestApplication } from '@nestjs/common';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { bootAgentApp, FakeAgentProvider } from './agent.fixture.js';

const ASKER_ID = randomUUID();
const TESTER_ID = randomUUID();
const SECTION = 'tools.key-value.intro';
const USAGE = { inputTokens: 100, outputTokens: 20 };
const ANSWER = {
  answer: 'ANSWER-MARKER press New.',
  coverage: 'ANSWERED',
  citedSectionIds: [SECTION],
  chosenActions: [],
  formWrites: [],
  focusFields: [],
};
const CASES = readFileSync(
  new URL('../../assistant-contract/questions.es.json', import.meta.url),
  'utf8',
);

class ProviderOfVersionOne extends FakeAgentProvider {
  override readonly name = 'anthropic';

  override async generate(request: ToolsAgentProviderRequest): Promise<ToolsAgentProviderAnswer> {
    await super.generate(request);
    return this.answer;
  }
}

describe('tools assistant as an agent (e2e, fake provider)', () => {
  const provider = new ProviderOfVersionOne();
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let tokens: Map<string, string>;
  let close: () => Promise<void>;
  let manualDir: string;
  let keyValue: ToolsKeyValueConfigService;
  let switches: { key: string; value: string | null }[] = [];
  const draftId = randomUUID();
  const batteryId = randomUUID();

  const rows = async (query: ReturnType<typeof sql>) =>
    (await db.execute<Record<string, any>>(query)).rows;

  const setKey = async (key: string, value: string | null) => {
    await db.execute(sql`UPDATE tools_key_value SET value = ${value} WHERE key = ${key}`);
    await keyValue.invalidateCache(key);
  };

  const setAgentLimit = (limit: number | null) =>
    db.execute(sql`UPDATE tools_agent SET monthly_token_limit = ${limit}
      WHERE code = 'assistant' AND bounded_context = 'tools'`);

  const assistantRuns = () =>
    rows(sql`
      SELECT r.* FROM tools_agent_run r
      JOIN tools_agent_version v ON v.id = r.version_id
      JOIN tools_agent_major m ON m.id = v.major_id
      JOIN tools_agent a ON a.id = m.agent_id
      WHERE a.code = 'assistant' ORDER BY r.row_id
    `);

  const graphql = (accountId: string, query: string, variables: object) =>
    request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${tokens.get(accountId)}`)
      .send({ query, variables });

  const ask = () =>
    graphql(
      ASKER_ID,
      `
        mutation ($payload: ToolsAskAssistantInput!) {
          toolsAskAssistantAssistantUsage(payload: $payload) {
            turnId
            answer
          }
        }
      `,
      {
        payload: {
          lang: 'es',
          conversationId: randomUUID(),
          question: 'QUESTION-MARKER how do I create one?',
          sectionIds: [SECTION],
        },
      },
    );

  const turnsOfAsker = () =>
    rows(sql`SELECT * FROM tools_assistant_conversation WHERE account_id = ${ASKER_ID}`);

  beforeAll(async () => {
    manualDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-assistant-agent-manual-'));
    writeFileSync(
      join(manualDir, 'manual-index.es.json'),
      JSON.stringify([
        {
          id: 'tools.key-value',
          title: 'Key values',
          route: null,
          permission: null,
          sectionIds: [SECTION],
          tour: null,
        },
      ]),
    );
    writeFileSync(
      join(manualDir, 'manual.es.json'),
      JSON.stringify([
        {
          id: SECTION,
          chapterId: 'tools.key-value',
          route: null,
          permission: null,
          navPath: [],
          actions: [],
          links: [],
          title: 'Key values',
          html: '<p>SECTION-MARKER</p>',
          text: 'SECTION-MARKER para crear una clave.',
        },
      ]),
    );

    ({ app, db, tokens, close } = await bootAgentApp(
      [provider],
      {
        [ASKER_ID]: ['tools.assistant.ask'],
        [TESTER_ID]: ['tools.agentCase.load', 'tools.agentBatteryRun.start'],
      },
      [{ token: MANUAL_ASSETS_DIR, value: manualDir }],
    ));
    keyValue = app.get(ToolsKeyValueConfigService, { strict: false });
    switches = (await rows(sql`
      SELECT key, value FROM tools_key_value
      WHERE key IN ('tools.assistant.isEnabled', 'tools.assistant.monthlyTokenCap')
    `)) as typeof switches;
    await setKey('tools.assistant.isEnabled', 'true');
    await setKey('tools.assistant.monthlyTokenCap', null);
  }, 60_000);

  beforeEach(async () => {
    provider.reset();
    provider.answer = { text: JSON.stringify(ANSWER), model: 'answered-model', usage: USAGE };
    await setAgentLimit(null);
  });

  afterAll(async () => {
    // What this suite wrote on the assistant agent: other suites may share the database.
    await db.execute(sql`DELETE FROM tools_agent_battery_run WHERE id = ${batteryId}`);
    await db.execute(sql`DELETE FROM tools_agent_case WHERE major_id IN (
      SELECT m.id FROM tools_agent_major m JOIN tools_agent a ON a.id = m.agent_id
      WHERE a.code = 'assistant' AND a.bounded_context = 'tools')`);
    await db.execute(sql`DELETE FROM tools_agent_run WHERE version_id = ${draftId}`);
    await db.execute(sql`DELETE FROM tools_agent_version WHERE id = ${draftId}`);
    await setAgentLimit(null);
    for (const { key, value } of switches) await setKey(key, value);
    await db.execute(sql`DELETE FROM tools_assistant_conversation WHERE account_id = ${ASKER_ID}`);
    await db.execute(sql`DELETE FROM tools_assistant_usage WHERE account_id = ${ASKER_ID}`);
    await close();
    rmSync(manualDir, { recursive: true, force: true });
  });

  it('answers with version 1.0 and names it in the turn', async () => {
    const response = await ask();

    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.toolsAskAssistantAssistantUsage.answer).toBe(ANSWER.answer);
    expect(provider.calls).toHaveLength(1);
    expect(provider.calls[0]!.text).toContain('SECTION-MARKER');
    const [turn] = await turnsOfAsker();
    expect(turn).toMatchObject({ agent_version: '1.0', model: 'answered-model' });
  });

  it('writes a run with the coverage and the tokens, and no text of the conversation', async () => {
    const before = (await assistantRuns()).length;
    provider.answer.text = JSON.stringify({
      ...ANSWER,
      formWrites: [{ field: 'status', value: 'FORM-MARKER' }],
    });

    await ask();

    const runs = await assistantRuns();
    expect(runs).toHaveLength(before + 1);
    const run = runs.at(-1)!;
    expect(run).toMatchObject({ status: 'COMPLETED', input_tokens: 100, output_tokens: 20 });
    expect(run.output).toMatchObject({ coverage: 'ANSWERED', citedSectionIds: [SECTION] });
    expect(run.output.formWrites).toEqual([{ field: 'status' }]);
    expect(JSON.stringify(run)).not.toMatch(/(QUESTION|ANSWER|SECTION|FORM)-MARKER/);
  });

  it('refuses a question with the message of the agent limit, without calling the provider', async () => {
    const turns = (await turnsOfAsker()).length;
    await setAgentLimit(0);

    const response = await ask();

    const [error] = response.body.errors;
    expect(error.extensions.originalError).toMatchObject({
      statusCode: 429,
      translation: 'tools.error.assistantAgentLimit',
    });
    expect(provider.calls).toHaveLength(0);
    expect(await turnsOfAsker()).toHaveLength(turns);
  });

  it('runs the questions of the contract as a battery of a new version', async () => {
    const loaded = await graphql(
      TESTER_ID,
      `
        mutation ($payload: ToolsLoadAgentCaseInput!) {
          toolsLoadAgentCase(payload: $payload)
        }
      `,
      { payload: { content: CASES } },
    );
    expect(loaded.body.errors).toBeUndefined();

    const [active] = await rows(sql`
      SELECT v.id, v.major_id FROM tools_agent_version v
      JOIN tools_agent_major m ON m.id = v.major_id
      JOIN tools_agent a ON a.id = m.agent_id
      WHERE a.code = 'assistant' AND v.status = 'ACTIVE'
    `);
    await db.execute(sql`
      INSERT INTO tools_agent_version (id, major_id, minor, status, provider, model, effort,
        max_tokens, system_prompt, message_template, descriptions, created_at, updated_at)
      SELECT ${draftId}, major_id, 1, 'DRAFT', provider, 'candidate-model', effort, max_tokens,
        system_prompt, message_template, descriptions, NOW(), NOW()
      FROM tools_agent_version WHERE id = ${active.id}
    `);
    provider.calls = [];
    const started = await graphql(
      TESTER_ID,
      `
        mutation ($payload: ToolsStartAgentBatteryRunInput!) {
          toolsStartAgentBatteryRun(payload: $payload)
        }
      `,
      { payload: { id: batteryId, candidateVersionId: draftId, repetitions: 1 } },
    );
    expect(started.body.errors).toBeUndefined();

    const statusOf = async () =>
      (await rows(sql`SELECT status FROM tools_agent_battery_run WHERE id = ${batteryId}`))[0]
        ?.status;
    await vi.waitFor(async () => expect(await statusOf()).toBe('COMPLETED'), {
      timeout: 30_000,
      interval: 100,
    });

    const results = await rows(sql`
      SELECT r.error, r.hits, c.name FROM tools_agent_battery_result r
      JOIN tools_agent_case c ON c.id = r.agent_case_id
      WHERE r.battery_run_id = ${batteryId} AND r.version_id = ${draftId}
    `);
    const cases = (JSON.parse(CASES) as { cases: unknown[] }).cases.length;
    expect(results).toHaveLength(cases);
    expect(results.filter(({ error }) => error !== null)).toEqual([]);
    // The fake answer cites the key-value introduction and chooses no action.
    expect(results.find(({ name }) => name === 'intro-purpose')!.hits).toEqual({
      coverage: true,
      citedSectionIds: true,
      chosenActions: true,
    });
    expect(results.find(({ name }) => name === 'create-steps')!.hits).toMatchObject({
      citedSectionIds: false,
      chosenActions: false,
    });
    expect(provider.calls.some(({ text }) => text.includes('SECTION-MARKER'))).toBe(true);
  }, 60_000);
});
