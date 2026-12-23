/**
 * E2E — the migration that moves the two key-values of the assistant to its agent (change
 * `add-agent-manager`, task 8.8). It runs the script of the file over the agent the boot
 * registered. Every case runs in a transaction that rolls back.
 */
import { toolsParseMigrationSql } from '@app/tools/migration/shared/functions/tools-parse-migration-sql.function.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { AppModule } from '../../../src/app.module.js';

const MODEL_KEY = 'tools.assistant.model';
const CAP_KEY = 'tools.assistant.monthlyTokenCap';
const PRICES_KEY = 'tools.assistant.models';
const PRICES = JSON.stringify({
  'customer-hosted': { hosting: 'HOSTED' },
  'customer-local': { hosting: 'SELF_HOSTED' },
});
const ROLLBACK = new Error('rollback-sentinel');

describe('migration of the assistant key-values (e2e)', () => {
  let app: INestApplication;
  let db: NodePgDatabase;
  const file = fileURLToPath(
    new URL(
      '../../../src/database/migrations/0009_move_assistant_model_and_cap_to_agent.sql',
      import.meta.url,
    ),
  );
  let upScript: string;
  let downScript: string;

  beforeAll(async () => {
    ({ upScript, downScript } = toolsParseMigrationSql(readFileSync(file, 'utf8'), file));
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });
  }, 60_000);

  afterAll(async () => {
    await app?.close();
  });

  const major = sql`SELECT m.id FROM tools_agent_major m JOIN tools_agent a ON a.id = m.agent_id
    WHERE a.bounded_context = 'tools' AND a.code = 'assistant' AND m.number = 1`;
  const agent = sql`bounded_context = 'tools' AND code = 'assistant'`;

  const setKey = async (tx: NodePgDatabase, key: string, value: string | null) => {
    await tx.execute(sql`DELETE FROM tools_key_value WHERE key = ${key}`);
    await tx.execute(sql`
      INSERT INTO tools_key_value (id, key, type, value, is_cached, is_active)
      VALUES (${randomUUID()}, ${key}, 'STRING', ${value}, true, true)`);
  };

  /** Runs `body` over an agent with no limit whose only active version is `1.0`, leaving no trace. */
  const isolated = async (body: (tx: NodePgDatabase) => Promise<void>) => {
    await expect(
      db.transaction(async (transaction) => {
        const tx = transaction as unknown as NodePgDatabase;
        await tx.execute(
          sql`UPDATE tools_agent_version SET status = 'RETIRED' WHERE major_id IN (${major})`,
        );
        await tx.execute(sql`UPDATE tools_agent_version SET status = 'ACTIVE'
          WHERE minor = 0 AND major_id IN (${major})`);
        await tx.execute(sql`UPDATE tools_agent SET monthly_token_limit = NULL WHERE ${agent}`);
        await tx.execute(sql`DELETE FROM tools_key_value WHERE key IN (${MODEL_KEY}, ${CAP_KEY})`);
        await setKey(tx, PRICES_KEY, PRICES);
        await body(tx);
        throw ROLLBACK;
      }),
    ).rejects.toBe(ROLLBACK);
  };

  const versions = async (tx: NodePgDatabase) =>
    (
      await tx.execute<Record<string, any>>(sql`
        SELECT id, minor, status, provider, model, effort, max_tokens, system_prompt,
               message_template, descriptions::text AS descriptions
        FROM tools_agent_version WHERE major_id IN (${major}) ORDER BY minor`)
    ).rows;

  const limit = async (tx: NodePgDatabase) =>
    (
      await tx.execute<{ monthly_token_limit: number | null }>(
        sql`SELECT monthly_token_limit FROM tools_agent WHERE ${agent}`,
      )
    ).rows[0]!.monthly_token_limit;

  const keys = async (tx: NodePgDatabase) =>
    (
      await tx.execute<{ key: string; value: string | null }>(sql`
        SELECT key, value FROM tools_key_value
        WHERE key IN (${MODEL_KEY}, ${CAP_KEY}, ${PRICES_KEY}) ORDER BY key`)
    ).rows;

  const onlyPrices = [{ key: PRICES_KEY, value: PRICES }];

  it.each([
    ['a hosted model', 'customer-hosted', 'anthropic', 'low'],
    ['a model the price table does not list', 'customer-unlisted', 'anthropic', 'low'],
    ['a self-hosted model', 'customer-local', 'openai-compatible', 'none'],
  ])(
    'creates, activates and records a version with %s, and deletes the key',
    async (_label, model, provider, effort) => {
      await isolated(async (tx) => {
        const before = await versions(tx);
        const first = before.find(({ minor }) => minor === 0)!;
        await setKey(tx, MODEL_KEY, model);

        await tx.execute(sql.raw(upScript));

        const after = await versions(tx);
        const added = after.find(({ status }) => status === 'ACTIVE')!;
        expect(added).toEqual({
          ...first,
          id: added.id,
          minor: Math.max(...before.map(({ minor }) => minor)) + 1,
          provider,
          model,
          effort,
        });
        expect(after.find(({ id }) => id === first.id)!.status).toBe('RETIRED');
        const activations = await tx.execute<Record<string, any>>(sql`
          SELECT previous_version_id, account_id, reason FROM tools_agent_activation
          WHERE version_id = ${added.id}`);
        expect(activations.rows).toEqual([
          {
            previous_version_id: first.id,
            account_id: null,
            reason: expect.stringContaining('key-value'),
          },
        ]);
        expect(await keys(tx)).toEqual(onlyPrices);

        await tx.execute(sql.raw(upScript));
        expect(await versions(tx)).toEqual(after);
      });
    },
  );

  it('only deletes the key when it names the model of 1.0', async () => {
    await isolated(async (tx) => {
      const before = await versions(tx);
      await setKey(tx, MODEL_KEY, before.find(({ minor }) => minor === 0)!.model);

      await tx.execute(sql.raw(upScript));

      expect(await versions(tx)).toEqual(before);
      expect(await keys(tx)).toEqual(onlyPrices);
    });
  });

  it('leaves a version a person activated as it is', async () => {
    await isolated(async (tx) => {
      await tx.execute(
        sql`UPDATE tools_agent_version SET status = 'RETIRED' WHERE major_id IN (${major})`,
      );
      await tx.execute(sql`
        INSERT INTO tools_agent_version (id, major_id, minor, status, provider, model, effort,
          max_tokens, system_prompt, message_template, descriptions, created_at, updated_at)
        SELECT ${randomUUID()}, major_id, 900, 'ACTIVE', provider, 'chosen-model', effort,
          max_tokens, system_prompt, message_template, descriptions, NOW(), NOW()
        FROM tools_agent_version WHERE minor = 0 AND major_id IN (${major})`);
      const before = await versions(tx);
      await setKey(tx, MODEL_KEY, 'customer-hosted');

      await tx.execute(sql.raw(upScript));

      expect(await versions(tx)).toEqual(before);
      expect(await keys(tx)).toEqual(onlyPrices);
    });
  });

  it('does nothing without the keys', async () => {
    await isolated(async (tx) => {
      const before = await versions(tx);

      await tx.execute(sql.raw(upScript));

      expect(await versions(tx)).toEqual(before);
      expect(await limit(tx)).toBeNull();
      expect(await keys(tx)).toEqual(onlyPrices);
    });
  });

  it.each([
    [null, null],
    ['5000000', 5_000_000],
    ['0', 0],
  ])('gives the agent the limit of a cap of %s and deletes the key', async (cap, expected) => {
    await isolated(async (tx) => {
      await setKey(tx, CAP_KEY, cap);

      await tx.execute(sql.raw(upScript));

      expect(await limit(tx)).toBe(expected);
      expect(await keys(tx)).toEqual(onlyPrices);
    });
  });

  it('keeps a limit a person already set', async () => {
    await isolated(async (tx) => {
      await tx.execute(sql`UPDATE tools_agent SET monthly_token_limit = 700 WHERE ${agent}`);
      await setKey(tx, CAP_KEY, '5000000');

      await tx.execute(sql.raw(upScript));

      expect(await limit(tx)).toBe(700);
      expect(await keys(tx)).toEqual(onlyPrices);
    });
  });

  it.each([
    [MODEL_KEY, 'customer-hosted'],
    [CAP_KEY, '5000000'],
  ])('fails and keeps %s when the agent is not registered', async (key, value) => {
    await isolated(async (tx) => {
      await tx.execute(sql`UPDATE tools_agent SET code = 'gone' WHERE ${agent}`);
      await setKey(tx, key, value);

      // A savepoint, so the failed script does not abort the outer transaction.
      await expect(tx.transaction((inner) => inner.execute(sql.raw(upScript)))).rejects.toThrow();

      expect((await keys(tx)).map((row) => row.key)).toContain(key);
    });
  });

  it.each([['5000000'], [null]])(
    'gives back both keys on the way down, with a limit of %s',
    async (cap) => {
      await isolated(async (tx) => {
        await setKey(tx, MODEL_KEY, 'customer-hosted');
        await setKey(tx, CAP_KEY, cap);
        await tx.execute(sql.raw(upScript));

        await tx.execute(sql.raw(downScript));
        await tx.execute(sql.raw(downScript));

        const restored = await tx.execute<Record<string, any>>(sql`
          SELECT key, value, type, is_active FROM tools_key_value
          WHERE key IN (${MODEL_KEY}, ${CAP_KEY}) ORDER BY key`);
        expect(restored.rows).toEqual([
          { key: MODEL_KEY, value: 'customer-hosted', type: 'STRING', is_active: true },
          { key: CAP_KEY, value: cap, type: 'NUMBER', is_active: true },
        ]);
      });
    },
  );
});
