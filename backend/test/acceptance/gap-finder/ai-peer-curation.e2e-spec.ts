/**
 * e2e acceptance — gap-finder AI layer + peer-curation pilot (add-gap-finder-ai-layer, Fase 4A).
 *
 * "peer curation (real DB)" — hub/judgment precedent (`judgment.e2e-spec.ts`): boots the full
 * AppModule (real DB, real Drizzle, real generated CRUD handlers) and pulls `LaunchStudyHandler`
 * directly from DI — no HTTP, no JWT. The FOUR source-adapter ports (`profile`, `fundamentals`,
 * `estimates`, `peers`) are overridden with deterministic fakes so ingestion needs no live FMP
 * call; `GAP_FINDER_LLM_PROVIDER` is overridden with a fake `LlmProvider` (D10 — NEVER a live LLM
 * call in tests) so the PEERS step's curation is fully scripted per scenario; `ComputeStudyHandler`
 * is overridden with a fake so the run reaches DONE without needing unrelated engine fixture data
 * (out of this change's lane — see `feedback_scope_stay_in_capability_lane`).
 *
 * Proves what the unit specs (mocked repositories) cannot: the REAL PEERS step wired between
 * ingestion and CALCULATION, writing REAL `peer_group.curationReason`/`isActive` through the
 * generated update handler, and the REAL degradation path (LLM throws) leaving peers untouched
 * while the run still reaches DONE (BR-030, BR-018's PEERS escape clause).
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

import { LlmDownError, LlmTaskNotConfiguredError } from '@app/gap-finder/ai';
import { ResolveTaskConfigService } from '@app/gap-finder/ai/application/resolve-task-config.service';
import { GAP_FINDER_LLM_PROVIDER } from '@app/gap-finder/ai/domain/ports';
import { ComputeStudyHandler } from '@app/gap-finder/engine/application/compute-study.handler';
// TYPE-ONLY import of the pipeline flow (erased at runtime) — a VALUE import here would make this
// spec the module-graph entry point into the gap-finder aggregate barrels (handler ↔ barrel
// cycle, hub/judgment precedent). The class VALUE is require()d in beforeAll AFTER AppModule has
// fully loaded the aggregates in its own (safe) order.
import type { LaunchStudyHandler } from '@app/gap-finder/pipeline/application/launch-study.handler';
import {
  GAP_FINDER_ESTIMATES_PROVIDER,
  GAP_FINDER_FUNDAMENTALS_PROVIDER,
  GAP_FINDER_PEERS_PROVIDER,
  GAP_FINDER_PROFILE_PROVIDER,
} from '@app/gap-finder/sources/infrastructure/ports';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { sql, type SQL } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { randomUUID } from 'node:crypto';
import { AppModule } from '../../../src/app.module';

type Row = Record<string, unknown>;

async function selectRows(db: NodePgDatabase, query: SQL): Promise<Row[]> {
  const { rows } = await db.execute<Row>(query);
  return rows;
}

/** Unique per suite run — avoids collisions with other e2e suites hitting the SAME real Postgres. */
const SUFFIX = randomUUID().slice(0, 6).toUpperCase();
const TARGET_1 = `E2EAI1${SUFFIX}`;
const PEER_KEEP_1 = `E2EAIK1${SUFFIX}`;
const PEER_DISCARD_1 = `E2EAID1${SUFFIX}`;
const TARGET_2 = `E2EAI2${SUFFIX}`;
const PEER_KEEP_2 = `E2EAIK2${SUFFIX}`;
const TARGET_3 = `E2EAI3${SUFFIX}`;
const PEER_KEEP_3 = `E2EAIK3${SUFFIX}`;

function fakeProfileFor(ticker: string) {
  return {
    assetId: { ticker, exchange: 'NASDAQ' },
    name: `${ticker} Inc.`,
    reportingCurrency: 'USD',
  };
}

describe('gap-finder AI peer-curation pilot (e2e, real DB)', () => {
  let app: INestApplication;
  let db: NodePgDatabase;
  let launchStudyHandler: LaunchStudyHandler;

  const profileProviderMock = { getProfile: jest.fn() };
  const fundamentalsProviderMock = { getAnnualFinancials: jest.fn().mockResolvedValue([]) };
  const estimatesProviderMock = { getEstimates: jest.fn().mockResolvedValue([]) };
  const peersProviderMock = { getPeers: jest.fn() };
  const llmProviderMock = {
    id: 'fake-e2e-llm',
    capabilities: { jsonMode: true, webSearch: false, promptCache: false, batch: false },
    complete: jest.fn(),
    completeJson: jest.fn(),
  };
  const computeStudyHandlerMock = { main: jest.fn().mockResolvedValue({ studyId: null }) };
  /**
   * `PeerCurationService.canCurate()` (F3 fix, BR-018 honesty) now reads `ai_task_config` via
   * `ResolveTaskConfigService` BEFORE the PEERS step runs — this suite is about the curation
   * OUTCOME (keep/discard/degrade), not about seeding a real `ai_task_config` row, so this
   * cross-cutting dependency is faked resolvable-by-default, same precedent as
   * `GAP_FINDER_LLM_PROVIDER` above. `mockResolvedValueOnce`/`mockRejectedValueOnce` per-test
   * override this default for the ONE call that scenario cares about.
   */
  const resolveTaskConfigMock = {
    resolve: jest
      .fn()
      .mockResolvedValue({ provider: 'fake', model: 'fake-model', params: null, fallback: null }),
  };

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'none';
    // Determinism (calque `judgment.e2e-spec.ts`): gate the crons that tick against the same
    // real Postgres this suite writes to.
    process.env.GAP_FINDER_STUDY_RUN_JANITOR_ENABLED = 'false';
    process.env.GAP_FINDER_SOURCE_HEALTHCHECK_ENABLED = 'false';

    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(GAP_FINDER_PROFILE_PROVIDER)
      .useValue(profileProviderMock)
      .overrideProvider(GAP_FINDER_FUNDAMENTALS_PROVIDER)
      .useValue(fundamentalsProviderMock)
      .overrideProvider(GAP_FINDER_ESTIMATES_PROVIDER)
      .useValue(estimatesProviderMock)
      .overrideProvider(GAP_FINDER_PEERS_PROVIDER)
      .useValue(peersProviderMock)
      .overrideProvider(GAP_FINDER_LLM_PROVIDER)
      .useValue(llmProviderMock)
      .overrideProvider(ResolveTaskConfigService)
      .useValue(resolveTaskConfigMock)
      .overrideProvider(ComputeStudyHandler)
      .useValue(computeStudyHandlerMock)
      .compile();

    app = moduleRef.createNestApplication();
    await app.init();

    // Deferred VALUE load AFTER AppModule finished loading (see type-only import note above).
    type PipelineModule =
      typeof import('@app/gap-finder/pipeline/application/launch-study.handler');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const pipeline: PipelineModule = require('@app/gap-finder/pipeline/application/launch-study.handler');
    launchStudyHandler = moduleRef.get(pipeline.LaunchStudyHandler, { strict: false });

    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });

    // Pre-clean: the e2e uuid mock (`test/mocks/uuid.mock.ts`) is a PER-PROCESS incrementing
    // counter starting at 1 — a previous run of this SAME file that crashed before its `afterAll`
    // (or was force-exited) can leave a `gap_finder_study_run` row whose id collides with THIS
    // run's first `uuid()` call, even though the ticker suffix differs. Sweep by the STABLE
    // "E2EAI" prefix (shared across all suffixes) rather than by this run's exact tickers.
    await db.execute(sql`
      DELETE FROM gap_finder_peer_group WHERE company_id IN
        (SELECT id FROM gap_finder_company WHERE ticker LIKE 'E2EAI%')
        OR peer_company_id IN (SELECT id FROM gap_finder_company WHERE ticker LIKE 'E2EAI%')
    `);
    await db.execute(sql`DELETE FROM gap_finder_study_run WHERE ticker LIKE 'E2EAI%'`);
    await db.execute(sql`DELETE FROM gap_finder_company WHERE ticker LIKE 'E2EAI%'`);

    profileProviderMock.getProfile.mockImplementation((assetId: { ticker: string }) =>
      Promise.resolve(fakeProfileFor(assetId.ticker)),
    );
  }, 120000);

  afterAll(async () => {
    if (db) {
      await db.execute(sql`
        DELETE FROM gap_finder_peer_group WHERE company_id IN
          (SELECT id FROM gap_finder_company WHERE ticker LIKE 'E2EAI%')
          OR peer_company_id IN (SELECT id FROM gap_finder_company WHERE ticker LIKE 'E2EAI%')
      `);
      await db.execute(sql`DELETE FROM gap_finder_study_run WHERE ticker LIKE 'E2EAI%'`);
      await db.execute(sql`DELETE FROM gap_finder_company WHERE ticker LIKE 'E2EAI%'`);
    }

    delete process.env.OAUTH_STRATEGY;
    delete process.env.GAP_FINDER_STUDY_RUN_JANITOR_ENABLED;
    delete process.env.GAP_FINDER_SOURCE_HEALTHCHECK_ENABLED;
    await app?.close();
  }, 60000);

  async function waitForRunFinished(
    runId: string,
    timeoutMs = 15000,
  ): Promise<{ status: string; error: string | null }> {
    const start = Date.now();

    while (Date.now() - start < timeoutMs) {
      const rows = await selectRows(
        db,
        sql`SELECT status, error FROM gap_finder_study_run WHERE id = ${runId}`,
      );
      const [row] = rows;

      if (row && (row.status === 'DONE' || row.status === 'FAILED')) {
        return { status: row.status, error: row.error as string | null };
      }

      await new Promise((resolve) => setTimeout(resolve, 150));
    }

    throw new Error(`Timed out waiting for study_run "${runId}" to finish.`);
  }

  async function peerGroupRows(targetTicker: string): Promise<Row[]> {
    return selectRows(
      db,
      sql`
        SELECT pg.is_active, pg.curation_reason, peer.ticker AS peer_ticker
        FROM gap_finder_peer_group pg
        JOIN gap_finder_company target ON target.id = pg.company_id
        JOIN gap_finder_company peer ON peer.id = pg.peer_company_id
        WHERE target.ticker = ${targetTicker}
      `,
    );
  }

  it('curates peers: discard sets isActive=false + curationReason, keep sets curationReason only, invented ticker ignored', async () => {
    peersProviderMock.getPeers.mockResolvedValue([
      { ticker: PEER_KEEP_1 },
      { ticker: PEER_DISCARD_1 },
    ]);
    llmProviderMock.completeJson.mockResolvedValueOnce({
      text: '',
      usage: { inputTokens: 10, outputTokens: 10 },
      providerId: 'fake-e2e-llm',
      model: 'fake-model',
      costUsd: null,
      data: [
        { ticker: PEER_DISCARD_1, keep: false, reason: 'different business model' },
        { ticker: PEER_KEEP_1, keep: true, reason: 'strong direct comparable' },
        { ticker: 'GHOSTTICKER-NOT-A-CANDIDATE', keep: false, reason: 'invented, must be ignored' },
      ],
    });

    const response = await launchStudyHandler.main({ ticker: TARGET_1, origin: 'MANUAL' });
    expect(response.status).toBe('QUEUED');

    const finished = await waitForRunFinished(response.runId);
    expect({ status: finished.status, error: finished.error }).toEqual({
      status: 'DONE',
      error: null,
    });

    const rows = await peerGroupRows(TARGET_1);
    expect(rows).toHaveLength(2);

    const discardRow = rows.find((row) => row.peer_ticker === PEER_DISCARD_1);
    expect(discardRow?.is_active).toBe(false);
    expect(discardRow?.curation_reason).toBe('different business model');

    const keepRow = rows.find((row) => row.peer_ticker === PEER_KEEP_1);
    expect(keepRow?.is_active).toBe(true);
    expect(keepRow?.curation_reason).toBe('strong direct comparable');

    // The invented ticker never created/modified any row — asserted implicitly by the exact
    // row count (2, matching the two REAL candidates) above.
  });

  it('degrades on LLM failure: peers left uncurated, no throw, run still reaches DONE', async () => {
    peersProviderMock.getPeers.mockResolvedValue([{ ticker: PEER_KEEP_2 }]);
    llmProviderMock.completeJson.mockRejectedValueOnce(new LlmDownError('fake-e2e-llm'));

    const response = await launchStudyHandler.main({ ticker: TARGET_2, origin: 'MANUAL' });
    expect(response.status).toBe('QUEUED');

    const finished = await waitForRunFinished(response.runId);
    expect({ status: finished.status, error: finished.error }).toEqual({
      status: 'DONE',
      error: null,
    });

    const rows = await peerGroupRows(TARGET_2);
    expect(rows).toHaveLength(1);
    expect(rows[0].is_active).toBe(true);
    expect(rows[0].curation_reason).toBeNull();
  });

  it('BR-018 honesty (F3 fix, real DB): no ai_task_config row (canCurate=false) — PEERS step is skipped, curate() never attempted, peers left untouched, run still reaches DONE', async () => {
    peersProviderMock.getPeers.mockResolvedValue([{ ticker: PEER_KEEP_3 }]);
    resolveTaskConfigMock.resolve.mockRejectedValueOnce(new LlmTaskNotConfiguredError('peer-curation'));
    const completeJsonCallsBefore = llmProviderMock.completeJson.mock.calls.length;

    const response = await launchStudyHandler.main({ ticker: TARGET_3, origin: 'MANUAL' });
    expect(response.status).toBe('QUEUED');

    const finished = await waitForRunFinished(response.runId);
    expect({ status: finished.status, error: finished.error }).toEqual({
      status: 'DONE',
      error: null,
    });

    // Unlike the "degrades on LLM failure" scenario above, curation was never even ATTEMPTED —
    // no ai_task_config row means it is a guaranteed no-op, so completeJson is never called.
    expect(llmProviderMock.completeJson.mock.calls.length).toBe(completeJsonCallsBefore);

    const rows = await peerGroupRows(TARGET_3);
    expect(rows).toHaveLength(1);
    expect(rows[0].is_active).toBe(true);
    expect(rows[0].curation_reason).toBeNull();
  });
});
