/**
 * e2e acceptance — gap-finder `gapFinderSystemHealth` query + `gapFinderRefreshSourceHealth`
 * mutation (add-gap-finder-system-health, V8 "Salud del sistema"). Same TWO-suite shape as
 * `post-mortem.e2e-spec.ts` / `judgment.e2e-spec.ts`:
 *
 * 1. "system-health aggregation (real DB)" — boots the full AppModule and pulls
 *    `SystemHealthHandler` directly from DI (no HTTP, no JWT). Seeds source_registry (one probed,
 *    one never-checked), study_run (stale RUNNING, fresh RUNNING, recent FAILED),
 *    ingestion_quarantine (2 unresolved groups + 1 resolved), and fx_rate (2 rows, one pair) via
 *    raw SQL, then asserts the REAL aggregation over REAL joined data.
 *
 *    @rule BR-GAPFINDER-027 — healthcheck honesty: a never-checked source stays UNKNOWN with null
 *    latency, never fabricated green.
 *    @rule BR-GAPFINDER-028 — janitor crash-recovery: the pipeline row's `stuckRuns` uses the
 *    EXACT threshold the janitor sweeps by; a fresh run never appears.
 *
 * 2. "system-health GraphQL auth" — minimal `GraphQLModule` wiring the REAL
 *    `GapFinderSystemHealthResolver` / `GapFinderRefreshSourceHealthResolver` behind their REAL
 *    `@Auth('gapFinder.health.access')` / `@Auth('gapFinder.health.run')`, handlers mocked:
 *    401 without token, Forbidden without the right permission, positive control with it.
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

import type { SystemHealthHandler } from '@app/gap-finder/system-health';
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

const PROBED_SOURCE_CODE = `e2e-probed-${randomUUID().slice(0, 8)}`;
const NEVER_CHECKED_SOURCE_CODE = `e2e-neverchecked-${randomUUID().slice(0, 8)}`;

const STALE_RUN_ID = randomUUID();
const FRESH_RUN_ID = randomUUID();
const FAILED_RUN_ID = randomUUID();
const STALE_RUN_TICKER = `E2EH${randomUUID().slice(0, 4).toUpperCase()}`;
const FRESH_RUN_TICKER = `E2EH${randomUUID().slice(0, 4).toUpperCase()}`;
const FAILED_RUN_TICKER = `E2EH${randomUUID().slice(0, 4).toUpperCase()}`;
const FAILED_RUN_ERROR = `e2e network timeout ${randomUUID().slice(0, 6)}`;

const QUARANTINE_RULE_A = `E2E health check: unresolved rule A ${randomUUID().slice(0, 6)}`;
const QUARANTINE_SOURCE_A = 'e2e-source-a';
const QUARANTINE_RULE_B = `E2E health check: unresolved rule B ${randomUUID().slice(0, 6)}`;
const QUARANTINE_SOURCE_B = 'e2e-source-b';

const FX_BASE = 'ZZZ';
const FX_QUOTE = 'USD';

describe('gap-finder system-health aggregation (e2e, real DB)', () => {
  let app: INestApplication;
  let db: NodePgDatabase;
  let handler: SystemHealthHandler;

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'none';
    // Determinism (judgment-day fix F4): both crons default ON at AppModule boot and run every
    // 15 minutes — a real tick during this suite's window would sweep our seeded stale RUNNING
    // run (janitor) or overwrite source_registry rows (healthcheck) mid-assertion. Neither cron's
    // OWN business logic is under test here, so disable both for this boot.
    process.env.GAP_FINDER_STUDY_RUN_JANITOR_ENABLED = 'false';
    process.env.GAP_FINDER_SOURCE_HEALTHCHECK_ENABLED = 'false';

    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();

    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const systemHealth =
      require('@app/gap-finder/system-health') as typeof import('@app/gap-finder/system-health');
    handler = moduleRef.get(systemHealth.SystemHealthHandler, { strict: false });

    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });

    // source_registry: one probed, one never-checked.
    await db.execute(sql`
      INSERT INTO gap_finder_source_registry (id, code, capabilities, is_active, health, last_healthcheck, last_latency_ms, created_at, updated_at)
      VALUES (${randomUUID()}, ${PROBED_SOURCE_CODE}, '["fundamentals"]'::jsonb, true, 'HEALTHY', NOW(), 150, NOW(), NOW())
    `);
    await db.execute(sql`
      INSERT INTO gap_finder_source_registry (id, code, capabilities, is_active, health, last_healthcheck, last_latency_ms, created_at, updated_at)
      VALUES (${randomUUID()}, ${NEVER_CHECKED_SOURCE_CODE}, '[]'::jsonb, true, 'UNKNOWN', NULL, NULL, NOW(), NOW())
    `);

    // study_run: stale RUNNING (janitor would sweep), fresh RUNNING (untouched), recent FAILED.
    await db.execute(sql`
      INSERT INTO gap_finder_study_run (id, ticker, origin, status, current_step, study_id, error, started_at, finished_at, created_at, updated_at)
      VALUES (${STALE_RUN_ID}, ${STALE_RUN_TICKER}, 'MANUAL', 'RUNNING', 'CALCULATION', NULL, NULL, NOW() - INTERVAL '40 minutes', NULL, NOW() - INTERVAL '40 minutes', NOW() - INTERVAL '40 minutes')
    `);
    await db.execute(sql`
      INSERT INTO gap_finder_study_run (id, ticker, origin, status, current_step, study_id, error, started_at, finished_at, created_at, updated_at)
      VALUES (${FRESH_RUN_ID}, ${FRESH_RUN_TICKER}, 'MANUAL', 'RUNNING', 'PEERS', NULL, NULL, NOW() - INTERVAL '2 minutes', NULL, NOW() - INTERVAL '2 minutes', NOW() - INTERVAL '2 minutes')
    `);
    await db.execute(sql`
      INSERT INTO gap_finder_study_run (id, ticker, origin, status, current_step, study_id, error, started_at, finished_at, created_at, updated_at)
      VALUES (${FAILED_RUN_ID}, ${FAILED_RUN_TICKER}, 'MANUAL', 'FAILED', NULL, NULL, ${FAILED_RUN_ERROR}, NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day')
    `);

    // ingestion_quarantine: 2 unresolved groups (one with 2 rows, incl. a resolved dup) + 1 resolved.
    await db.execute(sql`
      INSERT INTO gap_finder_ingestion_quarantine (id, source, payload, rule_violated, is_resolved, created_at, updated_at)
      VALUES (${randomUUID()}, ${QUARANTINE_SOURCE_A}, '{}'::jsonb, ${QUARANTINE_RULE_A}, false, NOW(), NOW())
    `);
    await db.execute(sql`
      INSERT INTO gap_finder_ingestion_quarantine (id, source, payload, rule_violated, is_resolved, created_at, updated_at)
      VALUES (${randomUUID()}, ${QUARANTINE_SOURCE_A}, '{}'::jsonb, ${QUARANTINE_RULE_A}, true, NOW(), NOW())
    `);
    await db.execute(sql`
      INSERT INTO gap_finder_ingestion_quarantine (id, source, payload, rule_violated, is_resolved, created_at, updated_at)
      VALUES (${randomUUID()}, ${QUARANTINE_SOURCE_B}, '{}'::jsonb, ${QUARANTINE_RULE_B}, false, NOW(), NOW())
    `);

    // fx_rate: two rows for a synthetic pair — the LATER rateDate must win.
    await db.execute(sql`
      INSERT INTO gap_finder_fx_rate (id, base_currency, quote_currency, rate_date, rate, source, ingested_at, created_at, updated_at)
      VALUES (${randomUUID()}, ${FX_BASE}, ${FX_QUOTE}, '2026-07-10T00:00:00.000Z', 1.2345, 'e2e', NOW() - INTERVAL '4 days', NOW(), NOW())
    `);
    await db.execute(sql`
      INSERT INTO gap_finder_fx_rate (id, base_currency, quote_currency, rate_date, rate, source, ingested_at, created_at, updated_at)
      VALUES (${randomUUID()}, ${FX_BASE}, ${FX_QUOTE}, '2026-07-12T00:00:00.000Z', 1.3456, 'e2e', NOW() - INTERVAL '2 days', NOW(), NOW())
    `);
  }, 120000);

  afterAll(async () => {
    if (db) {
      await db.execute(
        sql`DELETE FROM gap_finder_source_registry WHERE code IN (${PROBED_SOURCE_CODE}, ${NEVER_CHECKED_SOURCE_CODE})`,
      );
      await db.execute(
        sql`DELETE FROM gap_finder_study_run WHERE id IN (${STALE_RUN_ID}, ${FRESH_RUN_ID}, ${FAILED_RUN_ID})`,
      );
      await db.execute(
        sql`DELETE FROM gap_finder_ingestion_quarantine WHERE rule_violated IN (${QUARANTINE_RULE_A}, ${QUARANTINE_RULE_B})`,
      );
      await db.execute(
        sql`DELETE FROM gap_finder_fx_rate WHERE base_currency = ${FX_BASE} AND quote_currency = ${FX_QUOTE}`,
      );
    }

    delete process.env.OAUTH_STRATEGY;
    delete process.env.GAP_FINDER_STUDY_RUN_JANITOR_ENABLED;
    delete process.env.GAP_FINDER_SOURCE_HEALTHCHECK_ENABLED;
    await app?.close();
  }, 60000);

  it('a never-checked source stays UNKNOWN with null latency — never fabricated (@rule BR-GAPFINDER-027)', async () => {
    const result = await handler.main();

    const probed = result.sources.find((s) => s.code === PROBED_SOURCE_CODE)!;
    expect(probed.health).toBe('HEALTHY');
    expect(probed.lastLatencyMs).toBe(150);

    const neverChecked = result.sources.find((s) => s.code === NEVER_CHECKED_SOURCE_CODE)!;
    expect(neverChecked.health).toBe('UNKNOWN');
    expect(neverChecked.lastHealthcheck).toBeNull();
    expect(neverChecked.lastLatencyMs).toBeNull();
  });

  it('crons[] lists all 4 catalogued backend-native jobs (sin-dato never omits a row)', async () => {
    const result = await handler.main();

    expect(result.crons).toHaveLength(4);
    expect(result.crons.map((c) => c.job).sort()).toEqual(
      ['sourceHealthcheck', 'shadowReview', 'studyRunJanitor', 'surveillance'].sort(),
    );
  });

  it('pipeline.stuckRuns contains ONLY the stale run — the janitor threshold (@rule BR-GAPFINDER-028)', async () => {
    const result = await handler.main();

    expect(result.pipeline.stuckRuns.find((r) => r.id === STALE_RUN_ID)).toEqual(
      expect.objectContaining({ id: STALE_RUN_ID, ticker: STALE_RUN_TICKER, status: 'RUNNING' }),
    );
    expect(result.pipeline.stuckRuns.find((r) => r.id === FRESH_RUN_ID)).toBeUndefined();
  });

  it('pipeline.recentFailures counts our FAILED run and surfaces its error', async () => {
    const result = await handler.main();

    expect(result.pipeline.recentFailures.count).toBeGreaterThanOrEqual(1);
    // Our fixture is the freshest FAILED row inserted just now — must be the reported lastError
    // OR at minimum present somewhere recent; assert it is exactly the most recent since no other
    // test in this suite inserts a FAILED row with a MORE recent finishedAt.
    expect(result.pipeline.recentFailures.lastError).toBe(FAILED_RUN_ERROR);
  });

  it('pipeline.quarantine groups by (ruleViolated, source), excluding the resolved duplicate', async () => {
    const result = await handler.main();

    const groupA = result.pipeline.quarantine.groups.find(
      (g) => g.ruleViolated === QUARANTINE_RULE_A && g.source === QUARANTINE_SOURCE_A,
    );
    expect(groupA).toEqual({
      ruleViolated: QUARANTINE_RULE_A,
      source: QUARANTINE_SOURCE_A,
      count: 1,
    });

    const groupB = result.pipeline.quarantine.groups.find(
      (g) => g.ruleViolated === QUARANTINE_RULE_B && g.source === QUARANTINE_SOURCE_B,
    );
    expect(groupB).toEqual({
      ruleViolated: QUARANTINE_RULE_B,
      source: QUARANTINE_SOURCE_B,
      count: 1,
    });
  });

  it('pipeline.fxFreshness returns the MOST RECENT rateDate row for our synthetic pair', async () => {
    const result = await handler.main();

    const pair = result.pipeline.fxFreshness.find((f) => f.pair === `${FX_BASE}/${FX_QUOTE}`);
    expect(pair?.rateDate.slice(0, 10)).toBe('2026-07-12');
  });
});

// ---------------------------------------------------------------------------
// Suite 2 — GraphQL auth chain over the REAL resolvers (post-mortem.e2e-spec.ts calque)
// ---------------------------------------------------------------------------

const TEST_JWT_SECRET = 'gap-finder-system-health-e2e-secret';

const ENUM_TYPE_DEFS = `
  enum GapFinderSourceRegistryHealthEnum { HEALTHY DEGRADED DOWN UNKNOWN }
  enum GapFinderStudyRunStatusEnum { QUEUED RUNNING DONE FAILED }
  enum GapFinderStudyRunCurrentStepEnum { INGESTION PEERS CALCULATION SENTIMENT AI_ANALYSIS PERSISTENCE }
`;

const systemHealthHandlerMock = { main: jest.fn() };
const refreshSourceHealthHandlerMock = { main: jest.fn() };

const accountWithoutPermission = {
  id: 'e2e-account-no-health-perms',
  dPermissions: { all: ['gapFinder.company.get'] },
};

const accountWithAccess = {
  id: 'e2e-account-health-access',
  dPermissions: { all: ['gapFinder.health.access'] },
};

const accountWithRun = {
  id: 'e2e-account-health-run',
  dPermissions: { all: ['gapFinder.health.run'] },
};

describe('gap-finder system-health GraphQL auth (e2e)', () => {
  let app: INestApplication<App>;
  let tokenWithoutPermission: string;
  let tokenWithAccess: string;
  let tokenWithRun: string;

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const systemHealthApp =
      require('@app/gap-finder/system-health') as typeof import('@app/gap-finder/system-health');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const systemHealthApi =
      require('@api/gap-finder/system-health') as typeof import('@api/gap-finder/system-health');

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
              '../../../src/@api/gap-finder/system-health/graphql/gap-finder-system-health.graphql',
            ),
          ],
          typeDefs: ENUM_TYPE_DEFS,
        }),
      ],
      providers: [
        { provide: systemHealthApp.SystemHealthHandler, useValue: systemHealthHandlerMock },
        {
          provide: systemHealthApp.RefreshSourceHealthHandler,
          useValue: refreshSourceHealthHandlerMock,
        },
        systemHealthApi.GapFinderSystemHealthResolver,
        systemHealthApi.GapFinderRefreshSourceHealthResolver,
      ],
    })
    class SystemHealthGraphQLTestModule {}

    const moduleRef = await Test.createTestingModule({
      imports: [SystemHealthGraphQLTestModule],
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
          if (payload?.sub === accountWithAccess.id) return Promise.resolve(accountWithAccess);
          if (payload?.sub === accountWithRun.id) return Promise.resolve(accountWithRun);
          return Promise.resolve(accountWithoutPermission);
        },
      })
      .compile();

    app = moduleRef.createNestApplication();
    await app.init();

    const jwtService = new JwtService({ secret: TEST_JWT_SECRET });
    tokenWithoutPermission = jwtService.sign({ sub: accountWithoutPermission.id });
    tokenWithAccess = jwtService.sign({ sub: accountWithAccess.id });
    tokenWithRun = jwtService.sign({ sub: accountWithRun.id });
  }, 60000);

  afterAll(async () => {
    delete process.env.OAUTH_STRATEGY;
    await app?.close();
  });

  beforeEach(() => {
    systemHealthHandlerMock.main.mockReset();
    refreshSourceHealthHandlerMock.main.mockReset();
  });

  const systemHealthQuery = `
    query SystemHealth {
      gapFinderSystemHealth {
        sources { code isActive health lastHealthcheck lastLatencyMs capabilities }
        crons { job cronExpression enabled lastRunAt lastResult lastStatus }
        pipeline {
          stuckRuns { id ticker status currentStep updatedAt }
          recentFailures { count lastError }
          quarantine { total groups { ruleViolated source count } }
          fxFreshness { pair rateDate ingestedAt }
        }
      }
    }
  `;

  const refreshMutation = `
    mutation Refresh {
      gapFinderRefreshSourceHealth {
        code
        health
        lastLatencyMs
      }
    }
  `;

  it('gapFinderSystemHealth without a token is rejected (401)', async () => {
    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .send({ query: systemHealthQuery })
      .expect(200);

    expect(res.body.errors).toBeDefined();
    expect(systemHealthHandlerMock.main).not.toHaveBeenCalled();
  });

  it('gapFinderSystemHealth with a token but WITHOUT gapFinder.health.access is rejected (Forbidden)', async () => {
    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${tokenWithoutPermission}`)
      .set('Content-Type', 'application/json')
      .send({ query: systemHealthQuery })
      .expect(200);

    expect(res.body.errors).toBeDefined();
    expect(res.body.errors[0].message).toContain('Forbidden');
    expect(systemHealthHandlerMock.main).not.toHaveBeenCalled();
  });

  it('gapFinderSystemHealth WITH gapFinder.health.access returns the aggregation (positive control)', async () => {
    systemHealthHandlerMock.main.mockResolvedValue({
      sources: [],
      crons: [],
      pipeline: {
        stuckRuns: [],
        recentFailures: { count: 0, lastError: null },
        quarantine: { total: 0, groups: [] },
        fxFreshness: [],
      },
    });

    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${tokenWithAccess}`)
      .set('Content-Type', 'application/json')
      .send({ query: systemHealthQuery })
      .expect(200);

    expect(res.body.errors).toBeUndefined();
    expect(res.body.data.gapFinderSystemHealth.pipeline.quarantine).toEqual({
      total: 0,
      groups: [],
    });
    expect(systemHealthHandlerMock.main).toHaveBeenCalledTimes(1);
  });

  it('gapFinderRefreshSourceHealth without a token is rejected (401)', async () => {
    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .send({ query: refreshMutation })
      .expect(200);

    expect(res.body.errors).toBeDefined();
    expect(refreshSourceHealthHandlerMock.main).not.toHaveBeenCalled();
  });

  it('gapFinderRefreshSourceHealth with a token but WITHOUT gapFinder.health.run is rejected (Forbidden)', async () => {
    // Note: accountWithAccess has `.access` but NOT `.run` — proves the two permissions are
    // independent (design D7 — viewing does not authorize spending source budget).
    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${tokenWithAccess}`)
      .set('Content-Type', 'application/json')
      .send({ query: refreshMutation })
      .expect(200);

    expect(res.body.errors).toBeDefined();
    expect(res.body.errors[0].message).toContain('Forbidden');
    expect(refreshSourceHealthHandlerMock.main).not.toHaveBeenCalled();
  });

  it('gapFinderRefreshSourceHealth WITH gapFinder.health.run returns the updated sources[] (positive control)', async () => {
    refreshSourceHealthHandlerMock.main.mockResolvedValue([
      {
        code: 'fmp',
        isActive: true,
        health: 'HEALTHY',
        lastHealthcheck: null,
        lastLatencyMs: 120,
        capabilities: [],
      },
    ]);

    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${tokenWithRun}`)
      .set('Content-Type', 'application/json')
      .send({ query: refreshMutation })
      .expect(200);

    expect(res.body.errors).toBeUndefined();
    expect(res.body.data.gapFinderRefreshSourceHealth).toEqual([
      { code: 'fmp', health: 'HEALTHY', lastLatencyMs: 120 },
    ]);
    expect(refreshSourceHealthHandlerMock.main).toHaveBeenCalledTimes(1);
  });
});
