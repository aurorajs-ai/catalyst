/**
 * E2E — a test case of the assistant agent made from a stored conversation turn (change
 * `add-agent-manager`, task 8.6). Boots the real `AppModule`; no provider is called.
 */
import type { INestApplication } from '@nestjs/common';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { bootAgentApp, FakeAgentProvider } from './agent.fixture.js';

const READER_ID = randomUUID();
const LOADER_ID = randomUUID();
const BOTH_ID = randomUUID();
const ASKER_ID = randomUUID();
const TURN_ID = randomUUID();
const NAME = `e2e turn case ${TURN_ID}`;

describe('a test case of the assistant from a conversation turn (e2e)', () => {
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let tokens: Map<string, string>;
  let close: () => Promise<void>;

  const payload = {
    turnId: TURN_ID,
    name: NAME,
    question: 'How is a key created?',
    route: '/tools/key-value',
    coverage: 'ANSWERED',
    citedSectionIds: ['tools.key-value.intro'],
  };

  const create = (accountId: string, change: object = {}) =>
    request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${tokens.get(accountId)}`)
      .send({
        query: `
          mutation ($payload: ToolsCreateAssistantCaseInput!) {
            toolsCreateAssistantCaseAssistantConversation(payload: $payload)
          }
        `,
        variables: { payload: { ...payload, ...change } },
      });

  const createOverRest = (accountId: string) =>
    request(app.getHttpServer())
      .post('/tools/assistant-conversation/create-assistant-case')
      .set('Authorization', `Bearer ${tokens.get(accountId)}`)
      .send(payload);

  const cases = async () =>
    (
      await db.execute<Record<string, any>>(
        sql`SELECT * FROM tools_agent_case WHERE name = ${NAME} ORDER BY row_id`,
      )
    ).rows;

  beforeAll(async () => {
    ({ app, db, tokens, close } = await bootAgentApp([new FakeAgentProvider()], {
      [READER_ID]: ['tools.assistantConversation.get'],
      [LOADER_ID]: ['tools.agentCase.load'],
      [BOTH_ID]: ['tools.assistantConversation.get', 'tools.agentCase.load'],
    }));
    await db.execute(sql`
      INSERT INTO tools_assistant_conversation (id, account_id, account_username, conversation_id,
        lang, question, answer, coverage, sent_section_ids, cited_section_ids, input_tokens,
        output_tokens, offered_action_ids, is_tour_completed, created_at)
      VALUES (${TURN_ID}, ${ASKER_ID}, 'ACCOUNT-MARKER', ${randomUUID()}, 'es',
        'How does NAME-MARKER create a key?', 'ANSWER-MARKER', 'NOT_FOUND', ARRAY[]::varchar[],
        ARRAY[]::varchar[], 1, 1, ARRAY[]::varchar[], false, NOW())
    `);
  }, 60_000);

  afterAll(async () => {
    await db.execute(sql`DELETE FROM tools_agent_case WHERE name = ${NAME}`);
    await db.execute(sql`DELETE FROM tools_assistant_conversation WHERE id = ${TURN_ID}`);
    await close();
  });

  it.each([
    ['only the permission to read conversations', () => READER_ID],
    ['only the permission to load test cases', () => LOADER_ID],
  ])('refuses %s', async (_label, account) => {
    const graphql = await create(account());
    expect(graphql.body.errors[0].extensions.originalError.statusCode).toBe(403);
    await createOverRest(account()).expect(403);
    expect(await cases()).toEqual([]);
  });

  it('fails as not found on a turn that does not exist', async () => {
    const response = await create(BOTH_ID, { turnId: randomUUID() });

    expect(response.body.errors[0].extensions.originalError.statusCode).toBe(404);
    expect(await cases()).toEqual([]);
  });

  it('stores a case with no account and no answer, which outlives the turn', async () => {
    const graphql = await create(BOTH_ID);
    expect(graphql.body.errors).toBeUndefined();
    const rest = await createOverRest(BOTH_ID).expect(201);
    await db.execute(sql`DELETE FROM tools_assistant_conversation WHERE id = ${TURN_ID}`);

    const stored = await cases();
    expect(stored.map(({ id }) => id)).toEqual([
      graphql.body.data.toolsCreateAssistantCaseAssistantConversation,
      rest.text,
    ]);
    for (const row of stored) {
      expect(row).toMatchObject({
        input: null,
        run_id: null,
        starting_data: { question: payload.question, lang: 'es', route: payload.route },
        expected_values: { coverage: 'ANSWERED', citedSectionIds: payload.citedSectionIds },
      });
      expect(JSON.stringify(row)).not.toMatch(/(ACCOUNT|ANSWER|NAME)-MARKER/);
      expect(JSON.stringify(row)).not.toContain(ASKER_ID);
    }
  });
});
