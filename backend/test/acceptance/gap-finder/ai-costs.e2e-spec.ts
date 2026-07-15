/**
 * e2e acceptance — gap-finder `gapFinderAiCosts` query + the selector's
 * `gapFinderUpdateAiTaskConfigById` mutation (add-gap-finder-ai-costs-view, V7 "Costes de IA",
 * Fase 4B — closes the Valuation Gap Finder program at 9/9 views). Same TWO-suite shape as
 * `system-health.e2e-spec.ts`:
 *
 * 1. "ai-costs aggregation (real DB)" — boots the full AppModule and pulls `AiCostsHandler` +
 *    `BudgetCheckService` directly from DI (no HTTP, no JWT). Seeds a `study_run`, an
 *    `ai_task_config`, an `ai_price`, and `ai_usage` rows across TWO UTC months (one row with
 *    `costUsd: null`) via raw SQL, then asserts the REAL aggregation over REAL joined data:
 *
 *    @rule BR-GAPFINDER-029 — cost honesty: a `costUsd: null` row is excluded from every sum but
 *    COUNTED into `unpricedCalls`, never fabricated into a `0`.
 *
 *    `budget.monthToDateUsd`/`budgetUsd` are cross-checked against an INDEPENDENT
 *    `BudgetCheckService.checkBudget(now)` call — the single source of truth (design D2) — so this
 *    assertion holds regardless of any other data already in the (shared, real) `ai_usage` table.
 *    `meanCostPerStudyUsd`/`meanCostPerStudyDeltaUsd` are cross-checked against ground truth
 *    recomputed with independent raw SQL (not by re-invoking the handler's own aggregators) — the
 *    same robustness strategy, so the test cannot pass by tautology and cannot be poisoned by
 *    pre-existing rows in the shared e2e Postgres.
 *
 * 2. "ai-costs GraphQL auth" — minimal `GraphQLModule` wiring the REAL `GapFinderAiCostsResolver`
 *    (behind `@Auth('gapFinder.aiCosts.access')`) AND the REAL, ALREADY-GENERATED
 *    `GapFinderUpdateAiTaskConfigByIdResolver` (behind `@Auth('gapFinder.aiTaskConfig.update')`),
 *    handlers mocked: 401 without token, Forbidden without the right permission (INCLUDING cross-
 *    checks that `.access` cannot write and `.update` cannot read — design D8, menor privilegio),
 *    positive control with the right permission for each.
 */

// Mock ESM-importing module BEFORE imports (jwks-rsa ESM blocker — project memory).
jest.mock(
  '@aurora/modules/authentication/infrastructure/strategies/aurora-hub/aurora-hub-consumer.adapter',
  () => ({
    AuroraHubConsumerAdapter: class AuroraHubConsumerAdapterMock {
      getPassportOptions() {
        return { jwtFromRequest: () => null, secretOrKey: 'mock' };
      }
      validate(): Promise<Record<string, never>> {
        return Promise.resolve({});
      }
    },
  }),
);

import type { AiCostsHandler } from '@app/gap-finder/ai-costs';
import type { BudgetCheckService } from '@app/gap-finder/ai';
import { roundToScale } from '@app/gap-finder/judgment/domain/evaluators';
import { AuthenticationModule } from '@aurora/modules/authentication/authentication.module';
import { ACCOUNT_LOADER } from '@aurora/modules/authentication/domain/ports';
import { LocalProviderAdapter } from '@aurora/modules/authentication/infrastructure/strategies/local-provider/local-provider.adapter';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { CacheModule } from '@nestjs/cache-manager';
import { INestApplication, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { GraphQLModule } from '@nestjs/graphql';
import { JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { Test, TestingModule } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { ExtractJwt } from 'passport-jwt';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../../../src/app.module';

const SUFFIX = randomUUID().slice(0, 6).toUpperCase();
const STUDY_RUN_ID = randomUUID();
const TICKER = `E2EAC${SUFFIX}`;
const TASK_CONFIG_ID = randomUUID();
const TASK = `e2e-ai-costs-task-${SUFFIX}`;
const PROVIDER = `e2e-provider-${SUFFIX}`;
const MODEL = `e2e-model-${SUFFIX}`;
const USAGE_PRICED_1_ID = randomUUID();
const USAGE_PRICED_2_ID = randomUUID();
const USAGE_UNPRICED_ID = randomUUID();
const USAGE_PREVIOUS_MONTH_ID = randomUUID();
const PRICE_ID = randomUUID();

describe('gap-finder ai-costs aggregation (e2e, real DB)', () => {
  let app: INestApplication;
  let db: NodePgDatabase;
  let handler: AiCostsHandler;
  let budgetCheckService: BudgetCheckService;

  const now = new Date();
  const currentMonthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const nextMonthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
  const previousMonthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'none';
    // Determinism (calque system-health.e2e-spec.ts): neither cron's own logic is under test here.
    process.env.GAP_FINDER_STUDY_RUN_JANITOR_ENABLED = 'false';
    process.env.GAP_FINDER_SOURCE_HEALTHCHECK_ENABLED = 'false';

    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();

    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const aiCosts = require('@app/gap-finder/ai-costs') as typeof import('@app/gap-finder/ai-costs');
    handler = moduleRef.get(aiCosts.AiCostsHandler, { strict: false });

    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const ai = require('@app/gap-finder/ai') as typeof import('@app/gap-finder/ai');
    budgetCheckService = moduleRef.get(ai.BudgetCheckService, { strict: false });

    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });

    // study_run (satisfies ai_usage.study_run_id FK).
    await db.execute(sql`
      INSERT INTO gap_finder_study_run (id, ticker, origin, status, current_step, study_id, error, started_at, finished_at, created_at, updated_at)
      VALUES (${STUDY_RUN_ID}, ${TICKER}, 'MANUAL', 'DONE', NULL, NULL, NULL, NOW(), NOW(), NOW(), NOW())
    `);

    // ai_task_config: the task the per-task breakdown must join against.
    await db.execute(sql`
      INSERT INTO gap_finder_ai_task_config (id, task, provider, model, params, fallback, created_at, updated_at)
      VALUES (${TASK_CONFIG_ID}, ${TASK}, ${PROVIDER}, ${MODEL}, NULL, NULL, NOW(), NOW())
    `);

    // ai_price: makes (PROVIDER, MODEL) appear in availableModels.
    await db.execute(sql`
      INSERT INTO gap_finder_ai_price (id, provider, model, input_per_mtok, output_per_mtok, cached_per_mtok, valid_from, created_at, updated_at)
      VALUES (${PRICE_ID}, ${PROVIDER}, ${MODEL}, 3.0000, 15.0000, NULL, ${currentMonthStart.toISOString()}, NOW(), NOW())
    `);

    // ai_usage — current month: two priced calls on the SAME study run (10 + 20 = 30) + one
    // unpriced call (costUsd: null, BR-GAPFINDER-029 — excluded from the sum, counted).
    const currentMonthCalledAt1 = new Date(currentMonthStart.getTime() + 2 * 86_400_000).toISOString();
    const currentMonthCalledAt2 = new Date(currentMonthStart.getTime() + 3 * 86_400_000).toISOString();
    const currentMonthCalledAt3 = new Date(currentMonthStart.getTime() + 4 * 86_400_000).toISOString();
    await db.execute(sql`
      INSERT INTO gap_finder_ai_usage (id, called_at, provider, model, task, input_tokens, output_tokens, cached_tokens, cost_usd, study_run_id, prompt_version, created_at, updated_at)
      VALUES (${USAGE_PRICED_1_ID}, ${currentMonthCalledAt1}, ${PROVIDER}, ${MODEL}, ${TASK}, 100, 50, NULL, 10.000000, ${STUDY_RUN_ID}, NULL, NOW(), NOW())
    `);
    await db.execute(sql`
      INSERT INTO gap_finder_ai_usage (id, called_at, provider, model, task, input_tokens, output_tokens, cached_tokens, cost_usd, study_run_id, prompt_version, created_at, updated_at)
      VALUES (${USAGE_PRICED_2_ID}, ${currentMonthCalledAt2}, ${PROVIDER}, ${MODEL}, ${TASK}, 200, 100, NULL, 20.000000, ${STUDY_RUN_ID}, NULL, NOW(), NOW())
    `);
    await db.execute(sql`
      INSERT INTO gap_finder_ai_usage (id, called_at, provider, model, task, input_tokens, output_tokens, cached_tokens, cost_usd, study_run_id, prompt_version, created_at, updated_at)
      VALUES (${USAGE_UNPRICED_ID}, ${currentMonthCalledAt3}, ${PROVIDER}, ${MODEL}, ${TASK}, 50, 25, NULL, NULL, NULL, NULL, NOW(), NOW())
    `);

    // ai_usage — previous month: one priced call (5), same study run (distinct-per-month scoping).
    const previousMonthCalledAt = new Date(previousMonthStart.getTime() + 2 * 86_400_000).toISOString();
    await db.execute(sql`
      INSERT INTO gap_finder_ai_usage (id, called_at, provider, model, task, input_tokens, output_tokens, cached_tokens, cost_usd, study_run_id, prompt_version, created_at, updated_at)
      VALUES (${USAGE_PREVIOUS_MONTH_ID}, ${previousMonthCalledAt}, ${PROVIDER}, ${MODEL}, ${TASK}, 10, 5, NULL, 5.000000, ${STUDY_RUN_ID}, NULL, NOW(), NOW())
    `);
  }, 120000);

  afterAll(async () => {
    if (db) {
      await db.execute(
        sql`DELETE FROM gap_finder_ai_usage WHERE id IN (${USAGE_PRICED_1_ID}, ${USAGE_PRICED_2_ID}, ${USAGE_UNPRICED_ID}, ${USAGE_PREVIOUS_MONTH_ID})`,
      );
      await db.execute(sql`DELETE FROM gap_finder_ai_price WHERE id = ${PRICE_ID}`);
      await db.execute(sql`DELETE FROM gap_finder_ai_task_config WHERE id = ${TASK_CONFIG_ID}`);
      await db.execute(sql`DELETE FROM gap_finder_study_run WHERE id = ${STUDY_RUN_ID}`);
    }

    delete process.env.OAUTH_STRATEGY;
    delete process.env.GAP_FINDER_STUDY_RUN_JANITOR_ENABLED;
    delete process.env.GAP_FINDER_SOURCE_HEALTHCHECK_ENABLED;
    await app?.close();
  }, 60000);

  it('budget.monthToDateUsd/budgetUsd agree EXACTLY with an independent BudgetCheckService.checkBudget call (single source of truth, design D2)', async () => {
    const result = await handler.main(now);
    const budgetCheck = await budgetCheckService.checkBudget(now);

    // The handler rounds monthToDateUsd to [2] at its boundary (F3); checkBudget returns raw —
    // round the ground truth the same way or sub-cent rows in the shared DB flake this test.
    expect(result.budget.monthToDateUsd).toBe(roundToScale(budgetCheck.monthToDateUsd, 2));
    expect(result.budget.budgetUsd).toBe(budgetCheck.budgetUsd);
  });

  it('monthlyProviderCosts buckets OUR rows correctly per (month, provider), excluding the null-cost row from the sum but counting it (@rule BR-GAPFINDER-029)', async () => {
    const result = await handler.main(now);

    const currentBucket = result.monthlyProviderCosts.find(
      (b) => b.provider === PROVIDER && new Date(b.month).getTime() === currentMonthStart.getTime(),
    );
    expect(currentBucket).toEqual({
      month: currentMonthStart.toISOString(),
      provider: PROVIDER,
      costUsd: 30,
      unpricedCalls: 1,
    });

    const previousBucket = result.monthlyProviderCosts.find(
      (b) => b.provider === PROVIDER && new Date(b.month).getTime() === previousMonthStart.getTime(),
    );
    expect(previousBucket).toEqual({
      month: previousMonthStart.toISOString(),
      provider: PROVIDER,
      costUsd: 5,
      unpricedCalls: 0,
    });
  });

  it('tasks[] joins ai_task_config with this month\'s ai_usage aggregation by task', async () => {
    const result = await handler.main(now);

    const task = result.tasks.find((t) => t.task === TASK);
    expect(task).toEqual({
      id: TASK_CONFIG_ID,
      task: TASK,
      provider: PROVIDER,
      model: MODEL,
      monthCostUsd: 30,
      unitCostUsd: 10, // 30 / 3 total calls (2 priced + 1 unpriced)
      unpricedCalls: 1,
    });
  });

  it('availableModels surfaces our seeded ai_price (provider, model) pair', async () => {
    const result = await handler.main(now);

    expect(result.availableModels).toEqual(
      expect.arrayContaining([{ provider: PROVIDER, model: MODEL }]),
    );
  });

  it('meanCostPerStudyUsd/meanCostPerStudyDeltaUsd agree with ground truth recomputed by INDEPENDENT raw SQL (robust to any other data in the shared e2e Postgres)', async () => {
    const result = await handler.main(now);
    const budgetCheck = await budgetCheckService.checkBudget(now);

    const { rows: currentStudyRows } = await db.execute<{ n: string }>(sql`
      SELECT COUNT(DISTINCT study_run_id) AS n FROM gap_finder_ai_usage
      WHERE called_at >= ${currentMonthStart.toISOString()} AND called_at < ${nextMonthStart.toISOString()}
        AND study_run_id IS NOT NULL
    `);
    const currentStudyCount = Number(currentStudyRows[0].n);
    const expectedCurrentMean =
      currentStudyCount === 0
        ? null
        : roundToScale(roundToScale(budgetCheck.monthToDateUsd, 2) / currentStudyCount, 2);

    const { rows: previousSpendRows } = await db.execute<{ spend: string }>(sql`
      SELECT COALESCE(SUM(cost_usd), 0) AS spend FROM gap_finder_ai_usage
      WHERE called_at >= ${previousMonthStart.toISOString()} AND called_at < ${currentMonthStart.toISOString()}
    `);
    const { rows: previousStudyRows } = await db.execute<{ n: string }>(sql`
      SELECT COUNT(DISTINCT study_run_id) AS n FROM gap_finder_ai_usage
      WHERE called_at >= ${previousMonthStart.toISOString()} AND called_at < ${currentMonthStart.toISOString()}
        AND study_run_id IS NOT NULL
    `);
    const previousStudyCount = Number(previousStudyRows[0].n);
    const previousSpend = Number(previousSpendRows[0].spend);
    const expectedPreviousMean =
      previousStudyCount === 0 ? null : roundToScale(previousSpend / previousStudyCount, 2);

    const expectedDelta =
      expectedCurrentMean === null || expectedPreviousMean === null
        ? null
        : roundToScale(expectedCurrentMean - expectedPreviousMean, 2);

    expect(result.meanCostPerStudyUsd).toBe(expectedCurrentMean);
    expect(result.meanCostPerStudyDeltaUsd).toBe(expectedDelta);
    // Our fixture guarantees at least one distinct study run each month, so this assertion is
    // never vacuous (neither mean can be null purely because our OWN data is missing).
    expect(currentStudyCount).toBeGreaterThanOrEqual(1);
    expect(previousStudyCount).toBeGreaterThanOrEqual(1);
  });

  it('totalCalls includes our fixture rows within the 6-month window', async () => {
    const result = await handler.main(now);
    expect(result.totalCalls).toBeGreaterThanOrEqual(4);
  });
});

// ---------------------------------------------------------------------------
// Suite 2 — GraphQL auth chain over the REAL resolvers (system-health.e2e-spec.ts calque)
// ---------------------------------------------------------------------------

const TEST_JWT_SECRET = 'gap-finder-ai-costs-e2e-secret';

const aiCostsHandlerMock = { main: jest.fn() };
const updateAiTaskConfigHandlerMock = { main: jest.fn() };

const accountWithoutPermission = {
  id: 'e2e-account-no-ai-costs-perms',
  dPermissions: { all: ['gapFinder.company.get'] },
};

const accountWithAiCostsAccess = {
  id: 'e2e-account-ai-costs-access',
  dPermissions: { all: ['gapFinder.aiCosts.access'] },
};

const accountWithAiTaskConfigUpdate = {
  id: 'e2e-account-ai-task-config-update',
  dPermissions: { all: ['gapFinder.aiTaskConfig.update'] },
};

describe('gap-finder ai-costs GraphQL auth (e2e)', () => {
  let app: INestApplication<App>;
  let tokenWithoutPermission: string;
  let tokenWithAiCostsAccess: string;
  let tokenWithAiTaskConfigUpdate: string;

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const aiCostsApp = require('@app/gap-finder/ai-costs') as typeof import('@app/gap-finder/ai-costs');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const aiCostsApi = require('@api/gap-finder/ai-costs') as typeof import('@api/gap-finder/ai-costs');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const aiTaskConfigApp =
      require('@app/gap-finder/ai-task-config') as typeof import('@app/gap-finder/ai-task-config');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const aiTaskConfigApi =
      require('@api/gap-finder/ai-task-config') as typeof import('@api/gap-finder/ai-task-config');

    @Module({
      imports: [
        ConfigModule.forRoot({ isGlobal: true }),
        CacheModule.register({ isGlobal: true }),
        PassportModule.register({ defaultStrategy: 'jwt' }),
        AuthenticationModule,
        GraphQLModule.forRoot<ApolloDriverConfig>({
          driver: ApolloDriver,
          context: ({ req }: { req: unknown }) => ({ req }),
          typePaths: [
            join(__dirname, '../../../src/@aurora/modules/graphql/core.graphql'),
            join(
              __dirname,
              '../../../src/@api/gap-finder/ai-costs/graphql/gap-finder-ai-costs.graphql',
            ),
            join(
              __dirname,
              '../../../src/@api/gap-finder/ai-task-config/graphql/gap-finder-ai-task-config.graphql',
            ),
          ],
        }),
      ],
      providers: [
        { provide: aiCostsApp.AiCostsHandler, useValue: aiCostsHandlerMock },
        {
          provide: aiTaskConfigApp.GapFinderUpdateAiTaskConfigByIdHandler,
          useValue: updateAiTaskConfigHandlerMock,
        },
        aiCostsApi.GapFinderAiCostsResolver,
        aiTaskConfigApi.GapFinderUpdateAiTaskConfigByIdResolver,
      ],
    })
    class AiCostsGraphQLTestModule {}

    const moduleRef = await Test.createTestingModule({
      imports: [AiCostsGraphQLTestModule],
    })
      .overrideProvider(ACCOUNT_LOADER)
      .useValue({ loadById: jest.fn() })
      .overrideProvider(LocalProviderAdapter)
      .useValue({
        getPassportOptions: () => ({
          jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
          passReqToCallback: true,
          secretOrKey: TEST_JWT_SECRET,
        }),
        validate: (_req: unknown, payload: { sub?: string }) => {
          if (payload?.sub === accountWithAiCostsAccess.id) {
            return Promise.resolve(accountWithAiCostsAccess);
          }
          if (payload?.sub === accountWithAiTaskConfigUpdate.id) {
            return Promise.resolve(accountWithAiTaskConfigUpdate);
          }
          return Promise.resolve(accountWithoutPermission);
        },
      })
      .compile();

    app = moduleRef.createNestApplication();
    await app.init();

    const jwtService = new JwtService({ secret: TEST_JWT_SECRET });
    tokenWithoutPermission = jwtService.sign({ sub: accountWithoutPermission.id });
    tokenWithAiCostsAccess = jwtService.sign({ sub: accountWithAiCostsAccess.id });
    tokenWithAiTaskConfigUpdate = jwtService.sign({ sub: accountWithAiTaskConfigUpdate.id });
  }, 60000);

  afterAll(async () => {
    delete process.env.OAUTH_STRATEGY;
    await app?.close();
  });

  beforeEach(() => {
    aiCostsHandlerMock.main.mockReset();
    updateAiTaskConfigHandlerMock.main.mockReset();
  });

  const aiCostsQuery = `
    query AiCosts {
      gapFinderAiCosts {
        budget { monthToDateUsd budgetUsd unpricedCalls }
        totalCalls
      }
    }
  `;

  const updateMutation = `
    mutation UpdateAiTaskConfig($payload: GapFinderUpdateAiTaskConfigByIdInput!) {
      gapFinderUpdateAiTaskConfigById(payload: $payload) {
        id
        provider
        model
      }
    }
  `;

  it('gapFinderAiCosts without a token is rejected (401)', async () => {
    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .send({ query: aiCostsQuery })
      .expect(200);

    expect(res.body.errors).toBeDefined();
    expect(aiCostsHandlerMock.main).not.toHaveBeenCalled();
  });

  it('gapFinderAiCosts with a token but WITHOUT gapFinder.aiCosts.access is rejected (Forbidden)', async () => {
    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${tokenWithoutPermission}`)
      .set('Content-Type', 'application/json')
      .send({ query: aiCostsQuery })
      .expect(200);

    expect(res.body.errors).toBeDefined();
    expect(res.body.errors[0].message).toContain('Forbidden');
    expect(aiCostsHandlerMock.main).not.toHaveBeenCalled();
  });

  it('gapFinderAiCosts with ONLY gapFinder.aiTaskConfig.update (the WRITE permission) is still rejected — read and write are independent (design D8)', async () => {
    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${tokenWithAiTaskConfigUpdate}`)
      .set('Content-Type', 'application/json')
      .send({ query: aiCostsQuery })
      .expect(200);

    expect(res.body.errors).toBeDefined();
    expect(res.body.errors[0].message).toContain('Forbidden');
    expect(aiCostsHandlerMock.main).not.toHaveBeenCalled();
  });

  it('gapFinderAiCosts WITH gapFinder.aiCosts.access returns the aggregation (positive control)', async () => {
    aiCostsHandlerMock.main.mockResolvedValue({
      budget: { monthToDateUsd: 12.5, budgetUsd: 100, unpricedCalls: 0 },
      monthlyProviderCosts: [],
      meanCostPerStudyUsd: null,
      meanCostPerStudyDeltaUsd: null,
      tasks: [],
      availableModels: [],
      totalCalls: 3,
    });

    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${tokenWithAiCostsAccess}`)
      .set('Content-Type', 'application/json')
      .send({ query: aiCostsQuery })
      .expect(200);

    expect(res.body.errors).toBeUndefined();
    expect(res.body.data.gapFinderAiCosts.budget).toEqual({
      monthToDateUsd: 12.5,
      budgetUsd: 100,
      unpricedCalls: 0,
    });
    expect(aiCostsHandlerMock.main).toHaveBeenCalledTimes(1);
  });

  it('gapFinderUpdateAiTaskConfigById without a token is rejected (401)', async () => {
    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .send({
        query: updateMutation,
        variables: { payload: { id: randomUUID(), provider: 'openai', model: 'gpt-5' } },
      })
      .expect(200);

    expect(res.body.errors).toBeDefined();
    expect(updateAiTaskConfigHandlerMock.main).not.toHaveBeenCalled();
  });

  it('gapFinderUpdateAiTaskConfigById with ONLY gapFinder.aiCosts.access (the READ permission) is rejected — cannot write from the read-only view (design D8)', async () => {
    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${tokenWithAiCostsAccess}`)
      .set('Content-Type', 'application/json')
      .send({
        query: updateMutation,
        variables: { payload: { id: randomUUID(), provider: 'openai', model: 'gpt-5' } },
      })
      .expect(200);

    expect(res.body.errors).toBeDefined();
    expect(res.body.errors[0].message).toContain('Forbidden');
    expect(updateAiTaskConfigHandlerMock.main).not.toHaveBeenCalled();
  });

  it('gapFinderUpdateAiTaskConfigById WITH gapFinder.aiTaskConfig.update updates provider/model (positive control)', async () => {
    const id = randomUUID();
    updateAiTaskConfigHandlerMock.main.mockResolvedValue({
      id,
      task: 'narrative',
      provider: 'openai',
      model: 'gpt-5',
    });

    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${tokenWithAiTaskConfigUpdate}`)
      .set('Content-Type', 'application/json')
      .send({
        query: updateMutation,
        variables: { payload: { id, provider: 'openai', model: 'gpt-5' } },
      })
      .expect(200);

    expect(res.body.errors).toBeUndefined();
    expect(res.body.data.gapFinderUpdateAiTaskConfigById).toEqual({
      id,
      provider: 'openai',
      model: 'gpt-5',
    });
    expect(updateAiTaskConfigHandlerMock.main).toHaveBeenCalledTimes(1);
  });
});
