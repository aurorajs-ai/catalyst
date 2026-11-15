/**
 * E2E — atomic token increment of the assistant ledger (change `add-help-center-assistant`, task
 * 1.6). Runs against the real database: two increments of the same (account, period) started at the
 * same time must both be added, and a new period must create its own row.
 *
 * The migration of `tools_assistant_usage` is applied when the application boots. The test rows use
 * a random account id and are deleted in afterAll.
 */
import { ToolsDrizzleAssistantUsageRepository } from '@app/tools/assistant-usage/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { randomUUID } from 'node:crypto';
import { AppModule } from '../../../src/app.module.js';

type UsageRow = {
  period: string;
  account_username: string | null;
  input_tokens: string | number;
  output_tokens: string | number;
};

describe('ToolsDrizzleAssistantUsageRepository.increment (e2e, real database)', () => {
  const accountId = randomUUID();
  let app: INestApplication;
  let repository: ToolsDrizzleAssistantUsageRepository;
  let db: NodePgDatabase;

  const readRows = async (): Promise<UsageRow[]> => {
    const { rows } = await db.execute<UsageRow>(
      sql`SELECT period, account_username, input_tokens, output_tokens FROM tools_assistant_usage WHERE account_id = ${accountId} ORDER BY period`,
    );
    return rows;
  };

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();

    repository = app.get(ToolsDrizzleAssistantUsageRepository, { strict: false });
    db = app.get<NodePgDatabase>(DRIZZLE_CONNECTION, { strict: false });
  });

  afterAll(async () => {
    await db.execute(sql`DELETE FROM tools_assistant_usage WHERE account_id = ${accountId}`);
    await app.close();
  });

  it('adds two concurrent records of the same account and period, neither overwrites the other', async () => {
    await Promise.all([
      repository.increment({
        accountId,
        accountUsername: 'mlopez',
        period: '2026-10',
        inputTokens: 100,
        outputTokens: 10,
      }),
      repository.increment({
        accountId,
        accountUsername: 'mlopez',
        period: '2026-10',
        inputTokens: 200,
        outputTokens: 20,
      }),
    ]);

    const rows = await readRows();
    expect(rows).toHaveLength(1);
    expect(Number(rows[0].input_tokens)).toBe(300);
    expect(Number(rows[0].output_tokens)).toBe(30);
  });

  it('creates a new row for a new period and leaves the previous one unchanged', async () => {
    await repository.increment({
      accountId,
      accountUsername: 'mlopez',
      period: '2026-11',
      inputTokens: 5,
      outputTokens: 7,
    });

    const rows = await readRows();
    expect(rows.map((row) => row.period)).toEqual(['2026-10', '2026-11']);
    expect(Number(rows[0].input_tokens)).toBe(300);
    expect(Number(rows[1].input_tokens)).toBe(5);
    expect(Number(rows[1].output_tokens)).toBe(7);
  });

  it('refreshes the username of the row on the next increment of the same account and period', async () => {
    await repository.increment({
      accountId,
      accountUsername: 'mlopez',
      period: '2026-12',
      inputTokens: 1,
      outputTokens: 1,
    });
    await repository.increment({
      accountId,
      accountUsername: 'maria.lopez',
      period: '2026-12',
      inputTokens: 2,
      outputTokens: 2,
    });

    const rows = await readRows();
    const december = rows.find((row) => row.period === '2026-12');
    expect(december?.account_username).toBe('maria.lopez');
    expect(Number(december?.input_tokens)).toBe(3);
    // A previous month keeps the username it last saw.
    expect(rows.find((row) => row.period === '2026-10')?.account_username).toBe('mlopez');
  });
});
