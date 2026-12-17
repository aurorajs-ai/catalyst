import {
  CommonCreateAdministrativeAreasLevel1Handler,
  CommonGetAdministrativeAreasLevel1Handler,
} from '@app/common/administrative-area-level-1/index.js';
import { administrativeAreasLevel1, countries } from '@app/common/common.seed.js';
import {
  CommonCreateCountriesHandler,
  CommonGetCountriesHandler,
} from '@app/common/country/index.js';
import { coreLangs } from '@aurora/modules/lang/index.js';
import {
  DRIZZLE_CONNECTION,
  type HandlerMeta,
  type QueryStatement,
  WithSystemContext,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';

/**
 * Minimal transaction-opening surface of the Drizzle connection this seeder needs (kept
 * structural, mirroring `FiscalCatalogSeeder`'s `FiscalTransactionalConnection`, so unit tests
 * mock it without a live Postgres).
 */
interface CommonGeographyTransactionalConnection {
  transaction<T>(callback: (tx: unknown) => Promise<T>): Promise<T>;
}

/**
 * Boot-time seed of `common`'s core geography — `CommonCountry` (with every language row) and
 * `CommonAdministrativeAreaLevel1` — from the literal data in `common.seed.ts` (see
 * `blueprint/common/CONTEXT.md`). `FiscalCatalogSeeder` resolves ES/PT/IT and their territories
 * through this data, so it needs to have run first — see the ordering note in
 * `common.module.ts`.
 *
 * TWO INDEPENDENT gates, one per aggregate, each its own transaction: `CommonCountry` seeds only
 * when `common_country` has no row; `CommonAdministrativeAreaLevel1` seeds only when
 * `common_administrative_area_level_1` has no row. A table that already has data is left
 * untouched even while the other is empty and seeds. After the first seed the installation owns
 * the data — a row the installation deletes does not come back (same "seed once" contract as
 * `FiscalCatalogSeeder`).
 *
 * Countries: the generated `CommonCreateCountriesHandler` resolves the write language from
 * `handlerMeta.meta.contentLanguage` (the Content-Language header equivalent), never from the
 * payload — one batch call writes the base row (first language only) plus ONE companion i18n row
 * per item. `common.seed.ts` carries one entry per (country, language) pair tagged with `langId`
 * (248 countries x 5 languages = 1240 rows). This seeder groups by `langId`, resolves each group's
 * `iso6392` from `coreLangs` (the same ids `CommonLangSeeder` writes to `CommonLang`), and calls
 * the batch handler once per language — 5 calls, 248 countries each.
 *
 * Regions: `CommonCreateAdministrativeAreasLevel1Handler` has no i18n split, so all 3332 rows go
 * in ONE batch call.
 */
@Injectable()
export class CommonGeographySeeder implements OnApplicationBootstrap {
  private readonly logger = new Logger(CommonGeographySeeder.name);

  constructor(
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: CommonGeographyTransactionalConnection,
    private readonly getCountriesHandler: CommonGetCountriesHandler,
    private readonly createCountriesHandler: CommonCreateCountriesHandler,
    private readonly getAdministrativeAreasLevel1Handler: CommonGetAdministrativeAreasLevel1Handler,
    private readonly createAdministrativeAreasLevel1Handler: CommonCreateAdministrativeAreasLevel1Handler,
  ) {}

  @WithSystemContext('common.seeder')
  async onApplicationBootstrap(): Promise<void> {
    await this.seedCountries();
    await this.seedAdministrativeAreasLevel1();
  }

  private async seedCountries(): Promise<void> {
    const existingCountries = await this.getCountriesHandler.main({
      limit: 1,
    } satisfies QueryStatement);

    if (existingCountries.length > 0) {
      this.logger.log(
        'Common geography already present (at least one CommonCountry exists) — skipping the country seed.',
      );
      return;
    }

    const rowsByLangId = new Map<string, typeof countries>();
    for (const row of countries) {
      const group = rowsByLangId.get(row.langId);
      if (group) group.push(row);
      else rowsByLangId.set(row.langId, [row]);
    }

    await this.db.transaction(async (tx) => {
      const handlerMeta: Omit<HandlerMeta, 'meta'> = { repositoryOptions: { transaction: tx } };

      for (const [langId, rows] of rowsByLangId) {
        const lang = coreLangs.find((candidate) => candidate.id === langId);
        if (!lang) {
          throw new Error(
            `CommonGeographySeeder: common.seed.ts references unknown lang id "${langId}" — coreLangs must list it.`,
          );
        }

        // split off the seed-data-only fields (`langId` groups the row above, `availableLangs`
        // is not part of CommonCreateCountryInput) — everything else IS the create payload.
        const payload = rows.map(
          ({ langId: _langId, availableLangs: _availableLangs, ...rest }) => rest,
        );

        await this.createCountriesHandler.main(payload, {
          ...handlerMeta,
          meta: { contentLanguage: lang.iso6392 },
        });
      }
    });

    this.logger.log(
      `Seeded ${new Set(countries.map((country) => country.id)).size} CommonCountry rows across ${rowsByLangId.size} languages (${countries.length} translation rows).`,
    );
  }

  private async seedAdministrativeAreasLevel1(): Promise<void> {
    const existingAreas = await this.getAdministrativeAreasLevel1Handler.main({
      limit: 1,
    } satisfies QueryStatement);

    if (existingAreas.length > 0) {
      this.logger.log(
        'Common geography already present (at least one CommonAdministrativeAreaLevel1 exists) — skipping the region seed.',
      );
      return;
    }

    await this.db.transaction(async (tx) => {
      await this.createAdministrativeAreasLevel1Handler.main(administrativeAreasLevel1, {
        repositoryOptions: { transaction: tx },
      });
    });

    this.logger.log(
      `Seeded ${administrativeAreasLevel1.length} CommonAdministrativeAreaLevel1 rows.`,
    );
  }
}
