/**
 * E2E — the migration that moves the two model key-values of the portal to agent versions (change
 * `add-agent-manager`, task 7.6). It runs the script of the file over the agents the boot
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

const STEP_ONE_KEY = 'businessPartnerPortal.extractionStepOne.model';
const STEP_TWO_KEY = 'businessPartnerPortal.extractionStepTwo.model';
const CODES = ['invoice-fields', 'invoice-review', 'invoice-step-one'];
const ROLLBACK = new Error('rollback-sentinel');

describe('migration of the portal model key-values (e2e)', () => {
  let app: INestApplication;
  let db: NodePgDatabase;
  const file = fileURLToPath(
    new URL(
      '../../../src/database/migrations/0008_move_portal_models_to_agent_versions.sql',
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

  /** Runs `body` over agents whose only active version is `1.0`, and leaves no trace. */
  const isolated = async (body: (tx: NodePgDatabase) => Promise<void>) => {
    await expect(
      db.transaction(async (transaction) => {
        const tx = transaction as unknown as NodePgDatabase;
        const majors = sql`SELECT m.id FROM tools_agent_major m
          JOIN tools_agent a ON a.id = m.agent_id
          WHERE a.bounded_context = 'business-partner-portal' AND m.number = 1`;
        await tx.execute(
          sql`UPDATE tools_agent_version SET status = 'RETIRED' WHERE major_id IN (${majors})`,
        );
        await tx.execute(sql`UPDATE tools_agent_version SET status = 'ACTIVE'
          WHERE minor = 0 AND major_id IN (${majors})`);
        await tx.execute(
          sql`DELETE FROM tools_key_value WHERE key IN (${STEP_ONE_KEY}, ${STEP_TWO_KEY})`,
        );
        await body(tx);
        throw ROLLBACK;
      }),
    ).rejects.toBe(ROLLBACK);
  };

  const setKey = (tx: NodePgDatabase, key: string, value: string | null) =>
    tx.execute(sql`
      INSERT INTO tools_key_value (id, key, type, value, is_cached, is_active)
      VALUES (${randomUUID()}, ${key}, 'STRING', ${value}, true, true)`);

  const versions = async (tx: NodePgDatabase) =>
    (
      await tx.execute<Record<string, any>>(sql`
        SELECT a.code, v.id, v.minor, v.status, v.model, v.provider, v.effort, v.max_tokens,
               v.system_prompt, v.message_template, v.descriptions::text AS descriptions
        FROM tools_agent_version v
        JOIN tools_agent_major m ON m.id = v.major_id
        JOIN tools_agent a ON a.id = m.agent_id
        WHERE a.bounded_context = 'business-partner-portal' AND m.number = 1
        ORDER BY a.code, v.minor`)
    ).rows;

  const activeModels = async (tx: NodePgDatabase) =>
    Object.fromEntries(
      (await versions(tx))
        .filter(({ status }) => status === 'ACTIVE')
        .map(({ code, minor, model }) => [code, `${minor} ${model}`]),
    );

  const keys = async (tx: NodePgDatabase) =>
    (
      await tx.execute<{ key: string }>(sql`
        SELECT key FROM tools_key_value
        WHERE key IN (${STEP_ONE_KEY}, ${STEP_TWO_KEY}) ORDER BY key`)
    ).rows.map(({ key }) => key);

  it('creates, activates and records a version with the configured model, and deletes the keys', async () => {
    await isolated(async (tx) => {
      const before = await versions(tx);
      await setKey(tx, STEP_ONE_KEY, 'customer-one');
      await setKey(tx, STEP_TWO_KEY, 'customer-two');

      await tx.execute(sql.raw(upScript));

      const after = await versions(tx);
      expect(await keys(tx)).toEqual([]);
      expect(await activeModels(tx)).toEqual({
        'invoice-fields': expect.stringMatching(/^[1-9]\d* customer-two$/),
        'invoice-review': expect.stringMatching(/^[1-9]\d* customer-two$/),
        'invoice-step-one': expect.stringMatching(/^[1-9]\d* customer-one$/),
      });
      for (const code of CODES) {
        const own = before.filter((row) => row.code === code);
        const first = own.find((row) => row.minor === 0)!;
        const added = after.find((row) => row.code === code && row.status === 'ACTIVE')!;

        expect(added).toEqual({
          ...first,
          id: added.id,
          status: 'ACTIVE',
          minor: Math.max(...own.map((row) => row.minor)) + 1,
          model: added.model,
        });
        expect(after.find((row) => row.id === first.id)!.status).toBe('RETIRED');

        const activations = await tx.execute<Record<string, any>>(sql`
          SELECT previous_version_id, account_id, reason, created_at FROM tools_agent_activation
          WHERE version_id = ${added.id}`);
        expect(activations.rows).toEqual([
          {
            previous_version_id: first.id,
            account_id: null,
            reason: expect.stringContaining('key-value'),
            created_at: expect.anything(),
          },
        ]);
      }

      await tx.execute(sql.raw(upScript));
      expect(await versions(tx)).toEqual(after);
    });
  });

  it('only deletes the key when it names the model of 1.0', async () => {
    await isolated(async (tx) => {
      const before = await versions(tx);
      const modelOf = (code: string) =>
        before.find((row) => row.code === code && row.minor === 0)!.model;
      await setKey(tx, STEP_ONE_KEY, modelOf('invoice-step-one'));
      await setKey(tx, STEP_TWO_KEY, modelOf('invoice-fields'));

      await tx.execute(sql.raw(upScript));

      expect(await versions(tx)).toEqual(before);
      expect(await keys(tx)).toEqual([]);
    });
  });

  it('does nothing without the keys, and only deletes a key without a value', async () => {
    await isolated(async (tx) => {
      const before = await versions(tx);

      await tx.execute(sql.raw(upScript));
      expect(await versions(tx)).toEqual(before);

      await setKey(tx, STEP_ONE_KEY, null);
      await tx.execute(sql.raw(upScript));
      expect(await versions(tx)).toEqual(before);
      expect(await keys(tx)).toEqual([]);
    });
  });

  it('leaves the version a person activated', async () => {
    await isolated(async (tx) => {
      await setKey(tx, STEP_ONE_KEY, 'first-choice');
      await tx.execute(sql.raw(upScript));
      const chosen = await versions(tx);
      await setKey(tx, STEP_ONE_KEY, 'old-key');

      await tx.execute(sql.raw(upScript));

      expect(await versions(tx)).toEqual(chosen);
      expect(await keys(tx)).toEqual([]);
    });
  });

  it('fails and keeps the key when the agent of a configured model is missing', async () => {
    await isolated(async (tx) => {
      await tx.execute(sql`UPDATE tools_agent SET code = 'gone'
        WHERE bounded_context = 'business-partner-portal' AND code = 'invoice-review'`);
      await setKey(tx, STEP_TWO_KEY, 'customer-two');

      // A savepoint, so the failed script does not abort the outer transaction.
      await expect(tx.transaction((inner) => inner.execute(sql.raw(upScript)))).rejects.toThrow();

      expect(await keys(tx)).toEqual([STEP_TWO_KEY]);
    });
  });

  it('gives back the keys with the models of the active versions on the way down', async () => {
    await isolated(async (tx) => {
      await setKey(tx, STEP_ONE_KEY, 'customer-one');
      await setKey(tx, STEP_TWO_KEY, 'customer-two');
      await tx.execute(sql.raw(upScript));

      await tx.execute(sql.raw(downScript));
      await tx.execute(sql.raw(downScript));

      const restored = await tx.execute<Record<string, any>>(sql`
        SELECT key, value, type, is_active FROM tools_key_value
        WHERE key IN (${STEP_ONE_KEY}, ${STEP_TWO_KEY}) ORDER BY key`);
      expect(restored.rows).toEqual([
        { key: STEP_ONE_KEY, value: 'customer-one', type: 'STRING', is_active: true },
        { key: STEP_TWO_KEY, value: 'customer-two', type: 'STRING', is_active: true },
      ]);
    });
  });
});
