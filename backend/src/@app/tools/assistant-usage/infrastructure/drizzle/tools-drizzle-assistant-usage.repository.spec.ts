import type { AuditingRunner, DrizzleCriteria, DrizzleDatabaseLike } from '@aurorajs.dev/core-back';
import { drizzle } from 'drizzle-orm/node-postgres';
import { ToolsDrizzleAssistantUsageRepository } from './tools-drizzle-assistant-usage.repository.js';

/**
 * Builds the repository over a REAL Drizzle database whose pg client is a recorder: nothing reaches
 * Postgres, and the test reads the exact statements the repository asked it to run (how many, and
 * what each one does).
 */
function buildRepository() {
  const statements: Array<{ sql: string; params: unknown[] }> = [];
  const client = {
    query: vi.fn((query: { text: string } | string, params?: unknown[]) => {
      const config = typeof query === 'string' ? { text: query } : query;
      statements.push({
        sql: config.text,
        params: params ?? (config as { values?: unknown[] }).values ?? [],
      });
      return Promise.resolve({ rows: [], rowCount: 0, fields: [] });
    }),
  };
  const db = drizzle({ client: client as never });

  const repository = new ToolsDrizzleAssistantUsageRepository(
    db as unknown as DrizzleDatabaseLike,
    {} as DrizzleCriteria,
    {} as AuditingRunner,
  );

  return { repository, statements };
}

const ACCOUNT_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';

describe('ToolsDrizzleAssistantUsageRepository.increment', () => {
  it('adds the tokens in ONE upsert statement, never a read followed by a write', async () => {
    const { repository, statements } = buildRepository();

    await repository.increment({
      accountId: ACCOUNT_ID,
      period: '2026-10',
      inputTokens: 1200,
      outputTokens: 300,
    });

    expect(statements).toHaveLength(1);

    const { sql, params } = statements[0];
    expect(sql).toMatch(/^insert into "tools_assistant_usage"/i);
    expect(sql).toMatch(/on conflict \("account_id","period"\) do update set/i);
    // The existing row is added to, with the proposed row's value: it never overwrites.
    expect(sql).toMatch(
      /"input_tokens" = "tools_assistant_usage"\."input_tokens" \+ excluded\.input_tokens/i,
    );
    expect(sql).toMatch(
      /"output_tokens" = "tools_assistant_usage"\."output_tokens" \+ excluded\.output_tokens/i,
    );
    expect(params).toEqual(expect.arrayContaining([ACCOUNT_ID, '2026-10', 1200, 300]));
  });

  it('proposes a row of its own for the given period, so a new month creates a new row', async () => {
    const { repository, statements } = buildRepository();

    await repository.increment({
      accountId: ACCOUNT_ID,
      period: '2026-11',
      inputTokens: 5,
      outputTokens: 7,
    });

    const { params } = statements[0];
    expect(params).toContain('2026-11');
    expect(params).not.toContain('2026-10');
  });

  it('issues an independent statement per call, so two concurrent records are both applied by the database', async () => {
    const { repository, statements } = buildRepository();

    await Promise.all([
      repository.increment({
        accountId: ACCOUNT_ID,
        period: '2026-10',
        inputTokens: 100,
        outputTokens: 0,
      }),
      repository.increment({
        accountId: ACCOUNT_ID,
        period: '2026-10',
        inputTokens: 200,
        outputTokens: 0,
      }),
    ]);

    expect(statements).toHaveLength(2);
    expect(statements.map((statement) => statement.params)).toEqual([
      expect.arrayContaining([100]),
      expect.arrayContaining([200]),
    ]);
  });
});
