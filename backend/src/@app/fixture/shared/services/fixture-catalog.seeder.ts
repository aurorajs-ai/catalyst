import {
  FixtureCreateLargeCatalogItemsHandler,
  FixtureGetLargeCatalogItemsHandler,
} from '@app/fixture/large-catalog-item/index.js';
import {
  FixtureCreateSmallCatalogItemsHandler,
  FixtureGetSmallCatalogItemsHandler,
} from '@app/fixture/small-catalog-item/index.js';
import {
  DRIZZLE_CONNECTION,
  type HandlerMeta,
  type QueryStatement,
  WithSystemContext,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';

export const FIXTURE_SMALL_CATALOG_ITEM_COUNT = 12;
export const FIXTURE_LARGE_CATALOG_ITEM_COUNT = 600;

/** Structural transaction-opening surface of the Drizzle connection, so unit tests mock it. */
interface FixtureTransactionalConnection {
  transaction<T>(callback: (tx: unknown) => Promise<T>): Promise<T>;
}

/**
 * Index-derived UUID (v4-shaped): the group distinguishes the two catalogs, the index fills the
 * last segment. Deterministic so a fresh database always gets the same rows.
 */
function catalogId(group: 'a' | 'b', index: number): string {
  return `00000000-0000-4000-${group}000-${String(index).padStart(12, '0')}`;
}

function buildRows(group: 'a' | 'b', prefix: string, count: number) {
  return Array.from({ length: count }, (_, i) => {
    const n = String(i + 1).padStart(4, '0');
    return { id: catalogId(group, i + 1), code: `${prefix}-${n}`, name: `${prefix} item ${n}` };
  });
}

/**
 * Boot-time seed of the two catalogs the fixture relation hosts point at: a small one (the
 * `select` widgets render every row) and a large one (the search, async and grid widgets need
 * more rows than one page to be worth looking at). Host rows are never seeded.
 *
 * Each table is gated independently: a table that already has any row is left untouched, so an
 * installation that edited or emptied one catalog does not get the other one reseeded. The
 * tables that need seeding are written inside ONE Drizzle transaction, so a failure leaves them
 * empty and the next boot retries instead of the gate skipping a partial catalog.
 */
@Injectable()
export class FixtureCatalogSeeder implements OnApplicationBootstrap {
  private readonly logger = new Logger(FixtureCatalogSeeder.name);

  constructor(
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: FixtureTransactionalConnection,
    private readonly getSmallHandler: FixtureGetSmallCatalogItemsHandler,
    private readonly createSmallHandler: FixtureCreateSmallCatalogItemsHandler,
    private readonly getLargeHandler: FixtureGetLargeCatalogItemsHandler,
    private readonly createLargeHandler: FixtureCreateLargeCatalogItemsHandler,
  ) {}

  @WithSystemContext('fixture.seeder')
  async onApplicationBootstrap(): Promise<void> {
    const probe = { limit: 1 } satisfies QueryStatement;
    const seedSmall = (await this.getSmallHandler.main(probe)).length === 0;
    const seedLarge = (await this.getLargeHandler.main(probe)).length === 0;

    if (!seedSmall && !seedLarge) {
      this.logger.log('Fixture catalogs already present — skipping the seed.');
      return;
    }

    await this.db.transaction(async (tx) => {
      const handlerMeta: HandlerMeta = {
        timezone: process.env.TZ,
        repositoryOptions: { transaction: tx },
      };

      if (seedSmall) {
        await this.createSmallHandler.main(
          buildRows('a', 'SMALL', FIXTURE_SMALL_CATALOG_ITEM_COUNT),
          handlerMeta,
        );
      }
      if (seedLarge) {
        await this.createLargeHandler.main(
          buildRows('b', 'LARGE', FIXTURE_LARGE_CATALOG_ITEM_COUNT),
          handlerMeta,
        );
      }
    });

    this.logger.log(
      `Seeded fixture catalogs: small=${seedSmall ? FIXTURE_SMALL_CATALOG_ITEM_COUNT : 0}, ` +
        `large=${seedLarge ? FIXTURE_LARGE_CATALOG_ITEM_COUNT : 0}.`,
    );
  }
}
