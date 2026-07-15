/**
 * e2e acceptance — gap-finder `judgment` flow (add-gap-finder-decisions-watchlist, task 6.1).
 *
 * TWO suites, mirroring the repo's two e2e precedents:
 *
 * 1. "judgment flow (real DB)" — hub precedent (`test/acceptance/hub/hub-app-provisioning.e2e-spec.ts`):
 *    boots the full AppModule (real DB, real Drizzle, real generated CRUD handlers with their
 *    real `@ApplySchema` chain) and pulls the judgment handlers directly from DI — no HTTP, no
 *    JWT (the Jest+@Auth ESM limitation lives at the resolver, not the handler). Only the
 *    `ProfileProvider` port is overridden (deterministic live price / controllable source-down),
 *    exactly the boundary design D5 defines. This suite proves what the unit specs (mocked
 *    repositories) cannot: the REAL transaction threading through the generated handlers
 *    (design D2), real aggregate counts per outcome, and the REAL BR-GAPFINDER-001 enforcement
 *    chain (`@ApplySchema` + NOT NULL) rejecting incomplete decisions.
 *
 *    @rule BR-GAPFINDER-001 — the rule's own Tests section (cliter/gap-finder/business-rules/
 *    decision.md) demands: "el primer flujo hand-written que cree decisiones deberá traer su
 *    test citando esta regla". The rejection tests below (missing comment, missing studyId,
 *    price source down → 503, never fabricated) are that test.
 *
 * 2. "judgment GraphQL auth" — pipeline precedent (`pipeline.e2e-spec.ts`): a minimal
 *    `GraphQLModule` wiring `AuthenticationModule` (REAL guard chain, `LocalProviderAdapter`
 *    overridden to a deterministic HS256 secret) plus the THREE REAL resolvers behind their REAL
 *    `@Auth(...)` decorators, with the handlers mocked. Exercises the NEW permissions
 *    (`gapFinder.judgment.create` / `gapFinder.judgment.access`): 401 without token, Forbidden
 *    without the permission, and a positive control proving an authorized account gets through
 *    (so the 403s are permission checks, not a guard misconfiguration blocking everyone).
 *
 * Schema note (suite 2): `gap-finder-judgment.graphql` references six aggregate enums declared
 * in decision/position/watchlist-item.graphql. Loading those full schemas would cascade into
 * their relation types for no benefit — the minimal module redeclares just the six enums inline
 * (same "test double of the wire contract" spirit as pipeline.e2e-spec.ts's ENUM_TYPE_DEFS).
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

// TYPE-ONLY static imports of the judgment flow (erased at runtime) — a VALUE import here would
// make this spec the module-graph entry point into the gap-finder aggregate barrels (handler ↔
// barrel cycle, hub precedent). The class VALUES are require()d in beforeAll AFTER AppModule has
// fully loaded the aggregates in its own (safe) order.
import type {
  ClosePositionHandler,
  RecordDecisionHandler,
  RecordDecisionInput,
} from '@app/gap-finder/judgment';
import { SourceDownError } from '@app/gap-finder/sources/domain';
import { GAP_FINDER_PROFILE_PROVIDER } from '@app/gap-finder/sources/infrastructure/ports';
import { AuthenticationModule } from '@aurora/modules/authentication/authentication.module';
import { ACCOUNT_LOADER } from '@aurora/modules/authentication/domain/ports';
import { LocalProviderAdapter } from '@aurora/modules/authentication/infrastructure/strategies/local-provider/local-provider.adapter';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { CacheModule } from '@nestjs/cache-manager';
import { HttpException, INestApplication, Module } from '@nestjs/common';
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

// ---------------------------------------------------------------------------
// Suite 1 fixtures — unique per run to avoid collisions with seed/prior data
// ---------------------------------------------------------------------------

const E2E_COMPANY_ID = randomUUID();
const E2E_STUDY_ID = randomUUID();
const E2E_TICKER = `E2EJ${randomUUID().slice(0, 6).toUpperCase()}`;
/** Deterministic live quote the overridden ProfileProvider returns (design D5). */
const LIVE_PRICE = 47.25;

type Row = Record<string, unknown>;

async function selectRows(db: NodePgDatabase, query: SQL): Promise<Row[]> {
  const { rows } = await db.execute<Row>(query);
  return rows;
}

describe('gap-finder judgment flow (e2e, real DB)', () => {
  let app: INestApplication;
  let db: NodePgDatabase;
  let recordDecisionHandler: RecordDecisionHandler;
  let closePositionHandler: ClosePositionHandler;

  const profileProviderMock = {
    getProfile: jest.fn(),
  };

  /** IDs captured across the sequenced scenarios below. */
  const captured: {
    waitWatchlistItemId?: string;
    enterPositionId?: string;
  } = {};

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
    })
      .overrideProvider(GAP_FINDER_PROFILE_PROVIDER)
      .useValue(profileProviderMock)
      .compile();

    app = moduleRef.createNestApplication();
    await app.init();

    // Deferred VALUE load AFTER AppModule finished loading (see type-only import note above).
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const judgment =
      require('@app/gap-finder/judgment') as typeof import('@app/gap-finder/judgment');
    recordDecisionHandler = moduleRef.get(judgment.RecordDecisionHandler, { strict: false });
    closePositionHandler = moduleRef.get(judgment.ClosePositionHandler, { strict: false });

    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });

    // Fixtures: one company + one study (the decision anchor, BR-GAPFINDER-001) via raw SQL —
    // fixture setup, not flow under test.
    await db.execute(sql`
      INSERT INTO gap_finder_company (id, ticker, name, created_at, updated_at)
      VALUES (${E2E_COMPANY_ID}, ${E2E_TICKER}, 'Judgment E2E Co', NOW(), NOW())
    `);
    await db.execute(sql`
      INSERT INTO gap_finder_study (id, company_id, study_date, price, composite_score, verdict, net_debt_ebitda, created_at, updated_at)
      VALUES (${E2E_STUDY_ID}, ${E2E_COMPANY_ID}, NOW(), 45.0000, 62.5000, 'UNDERVALUED', 2.1000, NOW(), NOW())
    `);
  }, 120000);

  beforeEach(() => {
    profileProviderMock.getProfile.mockReset();
    profileProviderMock.getProfile.mockResolvedValue({
      assetId: { ticker: E2E_TICKER },
      price: LIVE_PRICE,
    });
  });

  afterAll(async () => {
    if (db) {
      await db.execute(sql`
        DELETE FROM gap_finder_position_event WHERE position_id IN
          (SELECT id FROM gap_finder_position WHERE company_id = ${E2E_COMPANY_ID})
      `);
      await db.execute(sql`DELETE FROM gap_finder_position WHERE company_id = ${E2E_COMPANY_ID}`);
      await db.execute(
        sql`DELETE FROM gap_finder_watchlist_item WHERE company_id = ${E2E_COMPANY_ID}`,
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

  async function countDecisions(): Promise<number> {
    const rows = await selectRows(
      db,
      sql`SELECT COUNT(*)::int AS n FROM gap_finder_decision WHERE company_id = ${E2E_COMPANY_ID}`,
    );
    return rows[0].n as number;
  }

  it('DISCARD writes exactly ONE aggregate: the decision, with the server-resolved priceAtDecision', async () => {
    const response = await recordDecisionHandler.main({
      outcome: 'DISCARD',
      studyId: E2E_STUDY_ID,
      companyId: E2E_COMPANY_ID,
      comment: 'Balance sheet too levered for my taste.',
      discardCategory: 'DEBT',
    });

    expect(response.outcome).toBe('DISCARD');
    expect(response.watchlistItemId).toBeUndefined();
    expect(response.positionId).toBeUndefined();

    const [decision] = await selectRows(
      db,
      sql`SELECT outcome, comment, study_id, price_at_decision FROM gap_finder_decision WHERE id = ${response.decisionId}`,
    );
    expect(decision.outcome).toBe('DISCARD');
    expect(decision.study_id).toBe(E2E_STUDY_ID);
    // Design D5: priceAtDecision comes from the LIVE source at record time, never from the input.
    expect(Number(decision.price_at_decision)).toBe(LIVE_PRICE);

    const watchlist = await selectRows(
      db,
      sql`SELECT id FROM gap_finder_watchlist_item WHERE decision_id = ${response.decisionId}`,
    );
    const positions = await selectRows(
      db,
      sql`SELECT id FROM gap_finder_position WHERE decision_id = ${response.decisionId}`,
    );
    expect(watchlist).toHaveLength(0);
    expect(positions).toHaveLength(0);
  });

  it('WAIT writes decision + watchlist-item WAITING in the same transaction', async () => {
    const response = await recordDecisionHandler.main({
      outcome: 'WAIT',
      studyId: E2E_STUDY_ID,
      companyId: E2E_COMPANY_ID,
      comment: 'Great business, wrong price. Wait for the range.',
      waitKind: 'VALUATION',
      interestPriceLow: 38,
      interestPriceHigh: 42,
    });

    expect(response.outcome).toBe('WAIT');
    expect(response.watchlistItemId).toBeDefined();
    captured.waitWatchlistItemId = response.watchlistItemId;

    const [decision] = await selectRows(
      db,
      sql`SELECT outcome, wait_kind, interest_price_low, interest_price_high FROM gap_finder_decision WHERE id = ${response.decisionId}`,
    );
    expect(decision.outcome).toBe('WAIT');
    expect(decision.wait_kind).toBe('VALUATION');
    expect(Number(decision.interest_price_low)).toBe(38);
    expect(Number(decision.interest_price_high)).toBe(42);

    const [item] = await selectRows(
      db,
      sql`SELECT status, company_id, decision_id FROM gap_finder_watchlist_item WHERE id = ${response.watchlistItemId}`,
    );
    expect(item.status).toBe('WAITING');
    expect(item.company_id).toBe(E2E_COMPANY_ID);
    expect(item.decision_id).toBe(response.decisionId);
  });

  it('ENTER writes decision + position OPEN + ENTRY event, and CONVERTS the active watch of the company (design D6)', async () => {
    expect(captured.waitWatchlistItemId).toBeDefined(); // sequenced after the WAIT scenario

    const response = await recordDecisionHandler.main({
      outcome: 'ENTER',
      studyId: E2E_STUDY_ID,
      companyId: E2E_COMPANY_ID,
      comment: 'Range reached; thesis intact. Entering.',
      entryPrice: 40,
      quantity: 100,
    });

    expect(response.outcome).toBe('ENTER');
    expect(response.positionId).toBeDefined();
    expect(response.positionEventId).toBeDefined();
    captured.enterPositionId = response.positionId;

    const [position] = await selectRows(
      db,
      sql`SELECT status, decision_id, opened_at FROM gap_finder_position WHERE id = ${response.positionId}`,
    );
    expect(position.status).toBe('OPEN');
    expect(position.decision_id).toBe(response.decisionId);
    expect(position.opened_at).not.toBeNull();

    const [event] = await selectRows(
      db,
      sql`SELECT kind, price, quantity FROM gap_finder_position_event WHERE id = ${response.positionEventId}`,
    );
    expect(event.kind).toBe('ENTRY');
    expect(Number(event.price)).toBe(40);
    expect(Number(event.quantity)).toBe(100);

    // Decision defaults benchmarkMarket to 'SPY' (design D5).
    const [decision] = await selectRows(
      db,
      sql`SELECT benchmark_market FROM gap_finder_decision WHERE id = ${response.decisionId}`,
    );
    expect(decision.benchmark_market).toBe('SPY');

    // The WAITING item from the previous scenario ends CONVERTED in the same transaction.
    const [watchItem] = await selectRows(
      db,
      sql`SELECT status FROM gap_finder_watchlist_item WHERE id = ${captured.waitWatchlistItemId}`,
    );
    expect(watchItem.status).toBe('CONVERTED');
  });

  // @rule BR-GAPFINDER-001 — comment / priceAtDecision / studyId are mandatory; enforcement is
  // the generated create handler's @ApplySchema chain, exercised here through the composite.
  it('rejects a decision without comment and persists NOTHING (@rule BR-GAPFINDER-001)', async () => {
    const before = await countDecisions();

    await expect(
      recordDecisionHandler.main({
        outcome: 'DISCARD',
        studyId: E2E_STUDY_ID,
        companyId: E2E_COMPANY_ID,
        comment: undefined,
        discardCategory: 'OTHER',
      } as unknown as RecordDecisionInput),
    ).rejects.toThrow();

    expect(await countDecisions()).toBe(before);
  });

  it('rejects a decision without studyId and persists NOTHING (@rule BR-GAPFINDER-001)', async () => {
    const before = await countDecisions();

    await expect(
      recordDecisionHandler.main({
        outcome: 'DISCARD',
        studyId: undefined,
        companyId: E2E_COMPANY_ID,
        comment: 'Anchorless decision must be rejected.',
        discardCategory: 'OTHER',
      } as unknown as RecordDecisionInput),
    ).rejects.toThrow();

    expect(await countDecisions()).toBe(before);
  });

  it('fails 503 and persists NOTHING when the live price source is down — priceAtDecision is never fabricated (@rule BR-GAPFINDER-001, design D5)', async () => {
    profileProviderMock.getProfile.mockRejectedValueOnce(new SourceDownError('fmp'));
    const before = await countDecisions();

    let caught: unknown;
    try {
      await recordDecisionHandler.main({
        outcome: 'DISCARD',
        studyId: E2E_STUDY_ID,
        companyId: E2E_COMPANY_ID,
        comment: 'Should never persist: no live price.',
        discardCategory: 'OTHER',
      });
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(HttpException);
    expect((caught as HttpException).getStatus()).toBe(503);
    expect(await countDecisions()).toBe(before);
  });

  // F2 (judgment-day fix) — every "persists NOTHING" case above fails BEFORE `db.transaction`
  // opens (pre-tx validation or a 503 mapped from the ProfileProvider), so none of them exercise
  // the ACTUAL rollback: a LATER write failing INSIDE the same open transaction, after EARLIER
  // writes already executed against the real connection. This is the D2 guarantee the design
  // banks on — if `RecordEnterHandler` ever forgot to thread `handlerMeta.repositoryOptions.
  // transaction` into the decision or position writes, they would commit independently and this
  // test would catch it (the ENTER outcome's `entryPrice` is only used by the THIRD write,
  // position-event, so decision + position have already run when the failure happens).
  //
  // The trigger: `entryPrice` clears the composite's pre-tx check (`entryPrice > 0`) but has 5
  // decimal digits, one more than `gap_finder_position_event.price`'s `decimal[12,4]` scale. The
  // generated `GapFinderCreatePositionEventHandler`'s `@ApplySchema`/`@Sanitize` throws a
  // BadRequestException BEFORE persisting — synchronously, INSIDE the open transaction — which
  // must roll back the decision + position rows the SAME call already wrote.
  it('a LATER write failing inside the SAME transaction rolls back the EARLIER writes (ENTER: decision + position committed, position-event fails, atomicity gate F2)', async () => {
    const before = await countDecisions();
    const [{ n: positionsBefore }] = await selectRows(
      db,
      sql`SELECT COUNT(*)::int AS n FROM gap_finder_position WHERE company_id = ${E2E_COMPANY_ID}`,
    );

    let caught: unknown;
    try {
      await recordDecisionHandler.main({
        outcome: 'ENTER',
        studyId: E2E_STUDY_ID,
        companyId: E2E_COMPANY_ID,
        comment: 'entryPrice with 5 decimals trips the position-event scale check mid-transaction.',
        entryPrice: 100.12345,
        quantity: 100,
      });
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(HttpException);
    expect((caught as HttpException).getStatus()).toBe(400);

    expect(await countDecisions()).toBe(before);
    const [{ n: positionsAfter }] = await selectRows(
      db,
      sql`SELECT COUNT(*)::int AS n FROM gap_finder_position WHERE company_id = ${E2E_COMPANY_ID}`,
    );
    expect(positionsAfter).toBe(positionsBefore);
  });

  it('closes the OPEN position: appends the EXIT event and computes rounded realized P/L (design D6)', async () => {
    expect(captured.enterPositionId).toBeDefined(); // sequenced after the ENTER scenario

    // Entry 40.00 × 100, exit 50.00 → realizedPnl 1000.00, realizedPnlPct 25.0000 (spec scenario).
    const response = await closePositionHandler.main({
      positionId: captured.enterPositionId as string,
      eventDate: '2026-07-13',
      exitPrice: 50,
      exitReason: 'THESIS_FULFILLED',
    });

    expect(response.status).toBe('CLOSED');
    expect(response.realizedPnl).toBe(1000);
    expect(response.realizedPnlPct).toBe(25);

    const [position] = await selectRows(
      db,
      sql`SELECT status, exit_reason, exit_kill_criterion, realized_pnl, realized_pnl_pct,
                 benchmark_sector_return_pct, benchmark_market_return_pct,
                 alpha_vs_sector_pct, alpha_vs_market_pct, closed_at
          FROM gap_finder_position WHERE id = ${captured.enterPositionId}`,
    );
    expect(position.status).toBe('CLOSED');
    expect(position.exit_reason).toBe('THESIS_FULFILLED');
    expect(position.exit_kill_criterion).toBeNull();
    expect(Number(position.realized_pnl)).toBe(1000);
    expect(Number(position.realized_pnl_pct)).toBe(25);
    expect(position.closed_at).not.toBeNull();
    // Benchmark/alpha stay NULL until the shadow cron (cambio 7) — out of scope here.
    expect(position.benchmark_sector_return_pct).toBeNull();
    expect(position.benchmark_market_return_pct).toBeNull();
    expect(position.alpha_vs_sector_pct).toBeNull();
    expect(position.alpha_vs_market_pct).toBeNull();

    const events = await selectRows(
      db,
      sql`SELECT kind FROM gap_finder_position_event WHERE position_id = ${captured.enterPositionId} ORDER BY created_at`,
    );
    expect(events.map((event) => event.kind)).toEqual(['ENTRY', 'EXIT']);
  });

  it('rejects closing an already-CLOSED position and appends NO new event (single-exit v1)', async () => {
    const before = await selectRows(
      db,
      sql`SELECT COUNT(*)::int AS n FROM gap_finder_position_event WHERE position_id = ${captured.enterPositionId}`,
    );

    let caught: unknown;
    try {
      await closePositionHandler.main({
        positionId: captured.enterPositionId as string,
        eventDate: '2026-07-14',
        exitPrice: 55,
        exitReason: 'BETTER_OPPORTUNITY',
      });
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(HttpException);
    expect((caught as HttpException).getStatus()).toBe(400);

    const after = await selectRows(
      db,
      sql`SELECT COUNT(*)::int AS n FROM gap_finder_position_event WHERE position_id = ${captured.enterPositionId}`,
    );
    expect(after[0].n).toBe(before[0].n);
  });
});

// ---------------------------------------------------------------------------
// Suite 2 — GraphQL auth chain over the REAL resolvers (pipeline calque)
// ---------------------------------------------------------------------------

const TEST_JWT_SECRET = 'gap-finder-judgment-e2e-secret';

/**
 * Test-double redeclaration of the enums `gap-finder-judgment.graphql` references (six from
 * decision/position/watchlist-item.graphql, plus `GapFinderStudyVerdictEnum` since
 * add-gap-finder-postmortem-review's `GapFinderHitRateBucket` type references it too).
 */
const ENUM_TYPE_DEFS = `
  enum GapFinderDecisionOutcomeEnum { DISCARD WAIT ENTER }
  enum GapFinderDecisionDiscardCategoryEnum { DEBT MOAT VALUATION COMPLEXITY SECTOR OTHER }
  enum GapFinderDecisionWaitKindEnum { VALUATION TIMING }
  enum GapFinderPositionStatusEnum { OPEN CLOSED }
  enum GapFinderPositionExitReasonEnum { THESIS_FULFILLED KILL_CRITERION STOP BETTER_OPPORTUNITY MISTAKE_ADMITTED LIQUIDITY_NEED }
  enum GapFinderWatchlistItemStatusEnum { WAITING ALERTED CONVERTED ARCHIVED }
  enum GapFinderStudyVerdictEnum { HIGHLY_OVERVALUED OVERVALUED FAIRLY_VALUED UNDERVALUED HIGHLY_UNDERVALUED }
`;

const recordDecisionHandlerMock = { main: jest.fn() };
const closePositionHandlerMock = { main: jest.fn() };
const surveillanceSnapshotHandlerMock = { main: jest.fn() };

/** Account WITHOUT any gapFinder.judgment.* permission — drives the 403 branches. */
const accountWithoutPermission = {
  id: 'e2e-account-no-judgment-perms',
  dPermissions: { all: ['gapFinder.company.get'] },
};

/** Account WITH the two new permissions — the positive control. */
const accountWithPermission = {
  id: 'e2e-account-judgment-perms',
  dPermissions: { all: ['gapFinder.judgment.access', 'gapFinder.judgment.create'] },
};

describe('gap-finder judgment GraphQL auth (e2e)', () => {
  let app: INestApplication<App>;
  let tokenWithoutPermission: string;
  let tokenWithPermission: string;

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    // Deferred VALUE load of the resolvers (same barrel-cycle guard as suite 1 — the resolvers
    // pull the judgment handlers, which pull the generated aggregate barrels).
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
        { provide: judgmentApp.RecordDecisionHandler, useValue: recordDecisionHandlerMock },
        { provide: judgmentApp.ClosePositionHandler, useValue: closePositionHandlerMock },
        {
          provide: judgmentApp.SurveillanceSnapshotHandler,
          useValue: surveillanceSnapshotHandlerMock,
        },
        judgmentApi.GapFinderRecordDecisionResolver,
        judgmentApi.GapFinderClosePositionResolver,
        judgmentApi.GapFinderSurveillanceSnapshotResolver,
      ],
    })
    class JudgmentGraphQLTestModule {}

    const moduleRef = await Test.createTestingModule({
      imports: [JudgmentGraphQLTestModule],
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
    recordDecisionHandlerMock.main.mockReset();
    closePositionHandlerMock.main.mockReset();
    surveillanceSnapshotHandlerMock.main.mockReset();
  });

  const recordMutation = `
    mutation Record($payload: GapFinderRecordDecisionInput!) {
      gapFinderRecordDecision(payload: $payload) { decisionId outcome watchlistItemId positionId positionEventId }
    }
  `;
  const closeMutation = `
    mutation Close($payload: GapFinderClosePositionInput!) {
      gapFinderClosePosition(payload: $payload) { positionId status realizedPnl realizedPnlPct }
    }
  `;
  const snapshotQuery = `
    query Snapshot {
      gapFinderSurveillanceSnapshot { watchlist { watchlistItemId } positions { positionId } }
    }
  `;

  const recordVariables = {
    payload: {
      studyId: randomUUID(),
      companyId: randomUUID(),
      outcome: 'DISCARD',
      comment: 'auth smoke',
      discardCategory: 'OTHER',
    },
  };

  it('gapFinderRecordDecision without a token is rejected (401)', async () => {
    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .send({ query: recordMutation, variables: recordVariables })
      .expect(200); // GraphQL always answers 200; the failure surfaces in `errors`.

    expect(res.body.errors).toBeDefined();
    expect(recordDecisionHandlerMock.main).not.toHaveBeenCalled();
  });

  it('gapFinderRecordDecision with a token but WITHOUT gapFinder.judgment.create is rejected (Forbidden)', async () => {
    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${tokenWithoutPermission}`)
      .set('Content-Type', 'application/json')
      .send({ query: recordMutation, variables: recordVariables })
      .expect(200);

    expect(res.body.errors).toBeDefined();
    expect(res.body.errors[0].message).toContain('Forbidden');
    expect(recordDecisionHandlerMock.main).not.toHaveBeenCalled();
  });

  it('gapFinderRecordDecision WITH gapFinder.judgment.create reaches the composite (positive control)', async () => {
    recordDecisionHandlerMock.main.mockResolvedValue({
      decisionId: 'decision-e2e-1',
      outcome: 'DISCARD',
    });

    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${tokenWithPermission}`)
      .set('Content-Type', 'application/json')
      .send({ query: recordMutation, variables: recordVariables })
      .expect(200);

    expect(res.body.errors).toBeUndefined();
    expect(res.body.data.gapFinderRecordDecision).toMatchObject({
      decisionId: 'decision-e2e-1',
      outcome: 'DISCARD',
      watchlistItemId: null,
      positionId: null,
    });
    expect(recordDecisionHandlerMock.main).toHaveBeenCalledTimes(1);
  });

  it('gapFinderClosePosition with a token but WITHOUT gapFinder.judgment.create is rejected (Forbidden)', async () => {
    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${tokenWithoutPermission}`)
      .set('Content-Type', 'application/json')
      .send({
        query: closeMutation,
        variables: {
          payload: {
            positionId: randomUUID(),
            eventDate: '2026-07-13T00:00:00.000Z',
            exitPrice: 50,
            exitReason: 'THESIS_FULFILLED',
          },
        },
      })
      .expect(200);

    expect(res.body.errors).toBeDefined();
    expect(res.body.errors[0].message).toContain('Forbidden');
    expect(closePositionHandlerMock.main).not.toHaveBeenCalled();
  });

  it('gapFinderSurveillanceSnapshot without a token is rejected (401)', async () => {
    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .send({ query: snapshotQuery })
      .expect(200);

    expect(res.body.errors).toBeDefined();
    expect(surveillanceSnapshotHandlerMock.main).not.toHaveBeenCalled();
  });

  it('gapFinderSurveillanceSnapshot with a token but WITHOUT gapFinder.judgment.access is rejected (Forbidden)', async () => {
    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${tokenWithoutPermission}`)
      .set('Content-Type', 'application/json')
      .send({ query: snapshotQuery })
      .expect(200);

    expect(res.body.errors).toBeDefined();
    expect(res.body.errors[0].message).toContain('Forbidden');
    expect(surveillanceSnapshotHandlerMock.main).not.toHaveBeenCalled();
  });

  it('gapFinderSurveillanceSnapshot WITH gapFinder.judgment.access returns the snapshot (positive control)', async () => {
    surveillanceSnapshotHandlerMock.main.mockResolvedValue({ watchlist: [], positions: [] });

    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${tokenWithPermission}`)
      .set('Content-Type', 'application/json')
      .send({ query: snapshotQuery })
      .expect(200);

    expect(res.body.errors).toBeUndefined();
    expect(res.body.data.gapFinderSurveillanceSnapshot).toEqual({ watchlist: [], positions: [] });
    expect(surveillanceSnapshotHandlerMock.main).toHaveBeenCalledTimes(1);
  });
});
