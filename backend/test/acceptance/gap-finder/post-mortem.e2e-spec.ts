/**
 * e2e acceptance — gap-finder `gapFinderPostMortem` query (add-gap-finder-postmortem-review,
 * task 5.1). Same TWO-suite shape as `judgment.e2e-spec.ts`:
 *
 * 1. "post-mortem aggregation (real DB)" — boots the full AppModule and pulls `PostMortemHandler`
 *    directly from DI (no HTTP, no JWT — see `judgment.e2e-spec.ts`'s docblock for why). Seeds a
 *    company/study/decisions/decision-review rows via raw SQL, then asserts the REAL aggregation
 *    over REAL joined data — proving what the unit specs (mocked get-handlers) cannot: the actual
 *    Drizzle relations wiring (`decisionReviews`, `study`, `decision.decisionReviews`) resolves the
 *    shape the pure evaluators expect.
 *
 *    @rule BR-GAPFINDER-025 — sin-dato where the shadow has no matured data; never a fabricated
 *    return. Benchmarks/alpha are asserted `null` throughout.
 *    @rule BR-GAPFINDER-026 — universal coverage: a DISCARD decision's matured review appears in
 *    `omissionCostByCategory`.
 *
 * 2. "post-mortem GraphQL auth" — minimal `GraphQLModule` wiring the REAL
 *    `GapFinderPostMortemResolver` behind its REAL `@Auth('gapFinder.judgment.access')`, handler
 *    mocked: 401 without token, Forbidden without the permission, positive control with it.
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

import type { PostMortemHandler } from '@app/gap-finder/judgment';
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
import { sql, type SQL } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { ExtractJwt } from 'passport-jwt';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../../../src/app.module';

const E2E_COMPANY_ID = randomUUID();
const E2E_STUDY_ID = randomUUID();
const E2E_TICKER = `E2EP${randomUUID().slice(0, 6).toUpperCase()}`;

type Row = Record<string, unknown>;

async function selectRows(db: NodePgDatabase, query: SQL): Promise<Row[]> {
  const { rows } = await db.execute<Row>(query);
  return rows;
}

describe('gap-finder post-mortem aggregation (e2e, real DB)', () => {
  let app: INestApplication;
  let db: NodePgDatabase;
  let handler: PostMortemHandler;

  const discardDecisionId = randomUUID();
  const enterDecisionId = randomUUID();

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'none';
    // Determinism (judgment-day fix F4, calque `system-health.e2e-spec.ts`): this suite boots the
    // full AppModule, whose study-run-janitor/source-healthcheck crons default ON and tick every
    // 15 minutes. Jest runs e2e spec files in parallel workers against the SAME real Postgres, so
    // an un-gated instance here could sweep/overwrite rows another concurrently-running gap-finder
    // e2e suite (e.g. `system-health.e2e-spec.ts`) depends on staying untouched.
    process.env.GAP_FINDER_STUDY_RUN_JANITOR_ENABLED = 'false';
    process.env.GAP_FINDER_SOURCE_HEALTHCHECK_ENABLED = 'false';

    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();

    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const judgment =
      require('@app/gap-finder/judgment') as typeof import('@app/gap-finder/judgment');
    handler = moduleRef.get(judgment.PostMortemHandler, { strict: false });

    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });

    await db.execute(sql`
      INSERT INTO gap_finder_company (id, ticker, name, created_at, updated_at)
      VALUES (${E2E_COMPANY_ID}, ${E2E_TICKER}, 'Post-mortem E2E Co', NOW(), NOW())
    `);
    await db.execute(sql`
      INSERT INTO gap_finder_study (id, company_id, study_date, price, composite_score, verdict, net_debt_ebitda, created_at, updated_at)
      VALUES (${E2E_STUDY_ID}, ${E2E_COMPANY_ID}, NOW(), 45.0000, 62.5000, 'UNDERVALUED', 2.1000, NOW(), NOW())
    `);

    // DISCARD decision, matured 12m review with a POSITIVE return (the discard cost money).
    await db.execute(sql`
      INSERT INTO gap_finder_decision (id, study_id, company_id, outcome, comment, discard_category, price_at_decision, created_at, updated_at)
      VALUES (${discardDecisionId}, ${E2E_STUDY_ID}, ${E2E_COMPANY_ID}, 'DISCARD', 'Too levered for my taste.', 'DEBT', 40.0000, NOW(), NOW())
    `);
    await db.execute(sql`
      INSERT INTO gap_finder_decision_review (id, decision_id, horizon_months, asset_return_pct, sector_return_pct, market_return_pct, alpha_vs_sector_pct, alpha_vs_market_pct, range_reached, computed_at, created_at, updated_at)
      VALUES (${randomUUID()}, ${discardDecisionId}, 12, 20.0000, NULL, NULL, NULL, NULL, NULL, NOW(), NOW(), NOW())
    `);

    // ENTER decision anchored to the UNDERVALUED study, matured 12m review with a POSITIVE return.
    await db.execute(sql`
      INSERT INTO gap_finder_decision (id, study_id, company_id, outcome, comment, price_at_decision, benchmark_market, created_at, updated_at)
      VALUES (${enterDecisionId}, ${E2E_STUDY_ID}, ${E2E_COMPANY_ID}, 'ENTER', 'Range reached; thesis intact.', 40.0000, 'SPY', NOW(), NOW())
    `);
    await db.execute(sql`
      INSERT INTO gap_finder_decision_review (id, decision_id, horizon_months, asset_return_pct, sector_return_pct, market_return_pct, alpha_vs_sector_pct, alpha_vs_market_pct, range_reached, computed_at, created_at, updated_at)
      VALUES (${randomUUID()}, ${enterDecisionId}, 12, 15.0000, NULL, NULL, NULL, NULL, NULL, NOW(), NOW(), NOW())
    `);
  }, 120000);

  afterAll(async () => {
    if (db) {
      await db.execute(
        sql`DELETE FROM gap_finder_decision_review WHERE decision_id IN (${discardDecisionId}, ${enterDecisionId})`,
      );
      await db.execute(sql`DELETE FROM gap_finder_decision WHERE company_id = ${E2E_COMPANY_ID}`);
      await db.execute(sql`DELETE FROM gap_finder_study WHERE id = ${E2E_STUDY_ID}`);
      await db.execute(sql`DELETE FROM gap_finder_company WHERE id = ${E2E_COMPANY_ID}`);
    }

    delete process.env.OAUTH_STRATEGY;
    delete process.env.GAP_FINDER_STUDY_RUN_JANITOR_ENABLED;
    delete process.env.GAP_FINDER_SOURCE_HEALTHCHECK_ENABLED;
    await app?.close();
  }, 60000);

  it('places the matured DISCARD review in the DEBT omission-cost bucket (@rule BR-GAPFINDER-026 universal coverage)', async () => {
    const result = await handler.main();

    const debt = result.omissionCostByCategory.find((b) => b.discardCategory === 'DEBT')!;
    expect(debt.n).toBeGreaterThanOrEqual(1);
    // Our fixture's DEBT discard has assetReturnPct 20; the mean over n>=1 fixtures must be finite.
    expect(debt.meanReturnPct).not.toBeNull();
  });

  it('places the matured ENTER review under its study verdict cube (UNDERVALUED)', async () => {
    const result = await handler.main();

    const undervalued = result.hitRateByVerdict.find((b) => b.verdict === 'UNDERVALUED')!;
    expect(undervalued.n).toBeGreaterThanOrEqual(1);
    expect(undervalued.rate).not.toBeNull();
  });

  it('benchmarks/alpha are always null in the response (@rule BR-GAPFINDER-025 honesty)', async () => {
    const result = await handler.main();

    expect(result.positionsPnl.overall.alphaVsSectorPct).toBeNull();
    expect(result.positionsPnl.overall.alphaVsMarketPct).toBeNull();
  });

  it('a verdict cube with no matured data reports rate: null, n: 0 (sin-dato, never fabricated)', async () => {
    const result = await handler.main();

    // No fixture ever produces a HIGHLY_OVERVALUED ENTER with a matured review.
    const highlyOvervalued = result.hitRateByVerdict.find(
      (b) => b.verdict === 'HIGHLY_OVERVALUED',
    )!;
    expect(highlyOvervalued.n).toBe(0);
    expect(highlyOvervalued.rate).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// Suite 2 — GraphQL auth chain over the REAL resolver (judgment.e2e-spec.ts calque)
// ---------------------------------------------------------------------------

const TEST_JWT_SECRET = 'gap-finder-postmortem-e2e-secret';

const ENUM_TYPE_DEFS = `
  enum GapFinderDecisionOutcomeEnum { DISCARD WAIT ENTER }
  enum GapFinderDecisionDiscardCategoryEnum { DEBT MOAT VALUATION COMPLEXITY SECTOR OTHER }
  enum GapFinderDecisionWaitKindEnum { VALUATION TIMING }
  enum GapFinderPositionStatusEnum { OPEN CLOSED }
  enum GapFinderPositionExitReasonEnum { THESIS_FULFILLED KILL_CRITERION STOP BETTER_OPPORTUNITY MISTAKE_ADMITTED LIQUIDITY_NEED }
  enum GapFinderWatchlistItemStatusEnum { WAITING ALERTED CONVERTED ARCHIVED }
  enum GapFinderStudyVerdictEnum { HIGHLY_OVERVALUED OVERVALUED FAIRLY_VALUED UNDERVALUED HIGHLY_UNDERVALUED }
`;

const postMortemHandlerMock = { main: jest.fn() };

const accountWithoutPermission = {
  id: 'e2e-account-no-postmortem-perms',
  dPermissions: { all: ['gapFinder.company.get'] },
};

const accountWithPermission = {
  id: 'e2e-account-postmortem-perms',
  dPermissions: { all: ['gapFinder.judgment.access'] },
};

describe('gap-finder post-mortem GraphQL auth (e2e)', () => {
  let app: INestApplication<App>;
  let tokenWithoutPermission: string;
  let tokenWithPermission: string;

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const judgmentApp =
      require('@app/gap-finder/judgment') as typeof import('@app/gap-finder/judgment');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const judgmentApi =
      require('@api/gap-finder/judgment') as typeof import('@api/gap-finder/judgment');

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
              '../../../src/@api/gap-finder/judgment/graphql/gap-finder-judgment.graphql',
            ),
          ],
          typeDefs: ENUM_TYPE_DEFS,
        }),
      ],
      providers: [
        { provide: judgmentApp.PostMortemHandler, useValue: postMortemHandlerMock },
        judgmentApi.GapFinderPostMortemResolver,
      ],
    })
    class PostMortemGraphQLTestModule {}

    const moduleRef = await Test.createTestingModule({
      imports: [PostMortemGraphQLTestModule],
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
        validate: (_req: unknown, payload: { sub?: string }) =>
          Promise.resolve(
            payload?.sub === accountWithPermission.id
              ? accountWithPermission
              : accountWithoutPermission,
          ),
      })
      .compile();

    app = moduleRef.createNestApplication();
    await app.init();

    const jwtService = new JwtService({ secret: TEST_JWT_SECRET });
    tokenWithoutPermission = jwtService.sign({ sub: accountWithoutPermission.id });
    tokenWithPermission = jwtService.sign({ sub: accountWithPermission.id });
  }, 60000);

  afterAll(async () => {
    delete process.env.OAUTH_STRATEGY;
    await app?.close();
  });

  beforeEach(() => {
    postMortemHandlerMock.main.mockReset();
  });

  const postMortemQuery = `
    query PostMortem {
      gapFinderPostMortem {
        waitEfficacy { reachedExecuted reachedNotExecuted notReached }
        positionsPnl { overall { meanRealizedPnlPct n alphaVsSectorPct alphaVsMarketPct } byExitReason { exitReason n } }
        postSaleReturn { meanDeltaPct n }
        omissionCostByCategory { discardCategory meanReturnPct n }
        hitRateByVerdict { verdict rate n }
      }
    }
  `;

  it('gapFinderPostMortem without a token is rejected (401)', async () => {
    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .send({ query: postMortemQuery })
      .expect(200);

    expect(res.body.errors).toBeDefined();
    expect(postMortemHandlerMock.main).not.toHaveBeenCalled();
  });

  it('gapFinderPostMortem with a token but WITHOUT gapFinder.judgment.access is rejected (Forbidden)', async () => {
    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${tokenWithoutPermission}`)
      .set('Content-Type', 'application/json')
      .send({ query: postMortemQuery })
      .expect(200);

    expect(res.body.errors).toBeDefined();
    expect(res.body.errors[0].message).toContain('Forbidden');
    expect(postMortemHandlerMock.main).not.toHaveBeenCalled();
  });

  it('gapFinderPostMortem WITH gapFinder.judgment.access returns the aggregation (positive control)', async () => {
    postMortemHandlerMock.main.mockResolvedValue({
      omissionCostByCategory: [],
      waitEfficacy: { reachedExecuted: 0, reachedNotExecuted: 0, notReached: 0 },
      positionsPnl: {
        overall: { meanRealizedPnlPct: null, n: 0, alphaVsSectorPct: null, alphaVsMarketPct: null },
        byExitReason: [],
      },
      postSaleReturn: { meanDeltaPct: null, n: 0 },
      hitRateByVerdict: [],
    });

    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${tokenWithPermission}`)
      .set('Content-Type', 'application/json')
      .send({ query: postMortemQuery })
      .expect(200);

    expect(res.body.errors).toBeUndefined();
    expect(res.body.data.gapFinderPostMortem.waitEfficacy).toEqual({
      reachedExecuted: 0,
      reachedNotExecuted: 0,
      notReached: 0,
    });
    expect(postMortemHandlerMock.main).toHaveBeenCalledTimes(1);
  });
});
