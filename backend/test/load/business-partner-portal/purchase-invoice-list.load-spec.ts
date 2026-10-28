/**
 * Load spec — AC#2 of T-161: the purchase invoice list answers filters and pagination at volume.
 *
 * Seeds `LOAD_INVOICE_COUNT` invoices into the throwaway database, then sends the exact GraphQL
 * query the frontend list sends (see `purchase-invoice-list-scenarios.ts`) for each scenario:
 * 3 warm-up runs, then 30 timed runs. Prints a p50/p95/max table and writes a JSON result file.
 * Not a behaviour test: it asserts nothing about the data. See ../README.md before running it.
 */
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { sql } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import request from 'supertest';
import { readLoadConfig } from '../shared/load-config.js';
import { assertLoadInfrastructure } from '../shared/load-infrastructure-guard.js';
import {
  writeLoadResult,
  type LoadScenarioResult,
  type PurchaseInvoiceListLoadResults,
} from '../shared/load-results.js';
import { formatStatsTable, summarize } from '../shared/load-stats.js';
import {
  createLoadAccount,
  createLoadApp,
  readPostgresVersion,
  type LoadAccount,
  type LoadApp,
} from './load-app.js';
import {
  PAGINATE_PURCHASE_INVOICE_HEADERS_QUERY,
  buildListScenarios,
  type ListScenario,
} from './purchase-invoice-list-scenarios.js';
import { cleanupPurchaseInvoices, seedPurchaseInvoices } from './purchase-invoice-seeder.js';

const WARM_UP_RUNS = 3;
const TIMED_RUNS = 30;
const PERMISSION = 'businessPartnerPortal.purchaseInvoiceHeader.get';

assertLoadInfrastructure(process.env);
const config = readLoadConfig(process.env);
const runKey = randomUUID().slice(0, 8);

describe('purchase invoice list — load', () => {
  let loadApp: LoadApp;
  let account: LoadAccount;
  let scenarios: ListScenario[] = [];
  let tableRowCount = 0;
  const results: LoadScenarioResult[] = [];

  const send = async (scenario: ListScenario) => {
    const response = await request(loadApp.app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${account.token}`)
      .set('Content-Type', 'application/json')
      .send({
        query: PAGINATE_PURCHASE_INVOICE_HEADERS_QUERY,
        variables: scenario.variables,
      })
      .expect(200);

    if (response.body.errors) {
      throw new Error(`${scenario.name}: ${JSON.stringify(response.body.errors)}`);
    }

    return response.body.data.pagination as { total: number; count: number; rows: unknown[] };
  };

  beforeAll(async () => {
    loadApp = await createLoadApp(config);
    account = await createLoadAccount(loadApp, [PERMISSION]);

    const dataset = await seedPurchaseInvoices(loadApp.db, {
      count: config.invoiceCount,
      runKey,
    });

    // The most populated state gives the heaviest filter result; the first legal entity (the
    // most frequent one) likewise.
    const countByState = new Map<string, number>();
    for (const invoice of dataset.invoices) {
      countByState.set(invoice.stateId, (countByState.get(invoice.stateId) ?? 0) + 1);
    }
    const [busiestStateId] = [...countByState.entries()].sort((a, b) => b[1] - a[1])[0];
    const { rows: stateRows } = await loadApp.db.execute<{ name: string }>(
      sql`SELECT name FROM automation_state_machine_state WHERE id = ${busiestStateId}`,
    );

    const inputs = {
      stateName: stateRows[0].name,
      legalEntityName: dataset.legalEntities[0].name,
      // First word of the most frequent partner's name: matches the tenant name through the EXISTS.
      searchTerm: dataset.tenants[0].name.split(' ')[0],
    };
    // The table also holds whatever the database copy already had: ask it for the real total.
    const [defaultPage] = buildListScenarios({ ...inputs, total: 0 });
    tableRowCount = (await send(defaultPage)).total;
    scenarios = buildListScenarios({ ...inputs, total: tableRowCount });
  }, 600_000);

  afterAll(async () => {
    if (!loadApp) {
      return;
    }
    await cleanupPurchaseInvoices(loadApp.db, runKey);
    await account?.cleanup();

    if (results.length > 0) {
      console.log(`\nPurchase invoice list — ${tableRowCount} rows in the table\n`);
      console.log(
        formatStatsTable(results.map(({ scenario, stats }) => ({ label: scenario, stats }))),
      );

      const payload: PurchaseInvoiceListLoadResults = { tableRowCount, scenarios: results };
      const path = writeLoadResult(
        'purchase-invoice-list',
        {
          postgresVersion: await readPostgresVersion(loadApp.db),
          config,
          queueConcurrency: {},
        },
        payload,
      );
      console.log(`\nResult written to ${path}`);
    }

    await loadApp.close();
  }, 600_000);

  it('measures every scenario of the frontend list', async () => {
    for (const scenario of scenarios) {
      for (let run = 0; run < WARM_UP_RUNS; run++) {
        await send(scenario);
      }

      const durations: number[] = [];
      for (let run = 0; run < TIMED_RUNS; run++) {
        const start = performance.now();
        await send(scenario);
        durations.push(performance.now() - start);
      }

      results.push({ scenario: scenario.name, stats: summarize(durations) });
    }
  });

  it('prints EXPLAIN (ANALYZE, BUFFERS) of the SQL behind the default page', async () => {
    const pool = (
      loadApp.moduleRef.get(DRIZZLE_CONNECTION, { strict: false }) as {
        $client: {
          query: (...args: unknown[]) => Promise<unknown>;
        };
      }
    ).$client;
    const captured: Array<{ text: string; values: unknown[] }> = [];
    const originalQuery = pool.query.bind(pool);

    // Records the statements Drizzle sends while the default page runs, then replays them under EXPLAIN.
    pool.query = (...args: unknown[]) => {
      const [first, second] = args as [string | { text: string; values?: unknown[] }, unknown[]?];
      captured.push(
        typeof first === 'string'
          ? { text: first, values: second ?? [] }
          : // Drizzle's node-postgres session sends query({ text, rowMode, types }, params).
            { text: first.text, values: first.values ?? second ?? [] },
      );
      return originalQuery(...args);
    };
    try {
      await send(scenarios[0]);
    } finally {
      pool.query = originalQuery;
    }

    const selects = captured.filter(
      ({ text }) =>
        /^\s*select/i.test(text) &&
        text.includes('business_partner_portal_purchase_invoice_header'),
    );
    if (selects.length === 0) {
      console.log('EXPLAIN: no SELECT on the invoice header table was captured.');
      return;
    }

    for (const [index, { text, values }] of selects.entries()) {
      const plan = (await originalQuery(`EXPLAIN (ANALYZE, BUFFERS) ${text}`, values)) as {
        rows: Array<Record<string, string>>;
      };
      console.log(
        `\n--- EXPLAIN (ANALYZE, BUFFERS) of statement ${index + 1}/${selects.length} ---`,
      );
      console.log(text);
      console.log(plan.rows.map((row) => row['QUERY PLAN']).join('\n'));
    }
  });
});
