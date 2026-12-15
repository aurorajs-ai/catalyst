import { FiscalCreatePositionHandler } from '@app/fiscal/position/index.js';
import {
  FiscalCreateTaxGroupHandler,
  FiscalGetTaxGroupsHandler,
} from '@app/fiscal/tax-group/index.js';
import { FiscalCreateTaxPositionHandler } from '@app/fiscal/tax-position/index.js';
import { FiscalCreateTaxHandler } from '@app/fiscal/tax/index.js';
import {
  DRIZZLE_CONNECTION,
  type HandlerMeta,
  type QueryStatement,
  WithSystemContext,
} from '@aurorajs.dev/core-back';
import {
  FISCAL_GEOGRAPHY_READER,
  type IFiscalGeographyReader,
} from '@bridges/fiscal/geography/index.js';
import { Inject, Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';

import {
  FISCAL_CATALOG_POSITIONS,
  FISCAL_CATALOG_TAX_GROUPS,
  FISCAL_CATALOG_TAXES,
} from './fiscal-catalog-seed.data.js';

/**
 * Minimal transaction-opening surface of the Drizzle connection this seeder needs (kept
 * structural, mirroring `HubCreateAppHandler`'s `HubTransactionalConnection`, so unit tests
 * mock it without a live Postgres). The callback-scoped `tx` handle is what travels through
 * every write call's `handlerMeta.repositoryOptions.transaction`.
 */
interface FiscalTransactionalConnection {
  transaction<T>(callback: (tx: unknown) => Promise<T>): Promise<T>;
}

/**
 * Boot-time seed of the default fiscal catalog (tax groups, fiscal positions, taxes and the
 * tax↔position pivot) for Spain, Portugal and Italy — see `blueprint/fiscal/CONTEXT.md` for what
 * this catalog includes and deliberately leaves out.
 *
 * Seeds ONLY on an EMPTY installation: it checks whether any `FiscalTaxGroup` row exists
 * (`FiscalGetTaxGroupsHandler.main({ limit: 1 })`) and, if so, creates nothing and logs one
 * line. The check looks at `FiscalTaxGroup` ONLY: as long as one group remains, a tax, a
 * position or a tax↔position link the installation deletes (the pivot has no `isActive`) or
 * renames stays that way, and a future addition to the default catalog will not reach it
 * either. Deleting EVERY tax group makes the check see an empty catalog again, so the next
 * boot seeds once more — and fails on an id conflict if a position or tax with the same
 * literal id is still there (deleting only the groups does not, by itself, reset the catalog).
 *
 * Every country/region the catalog needs is resolved through `FISCAL_GEOGRAPHY_READER` BEFORE
 * any write — a missing one fails boot naming it, with the transaction never opened and
 * nothing written. All writes then run inside ONE Drizzle transaction (the generated create
 * handlers accept a `repositoryOptions.transaction` handle, exactly like
 * `HubCreateAppHandler`'s multi-write flow), so a failure partway through leaves the catalog
 * EMPTY and the next boot retries cleanly instead of leaving a partial catalog the empty-gate
 * above would then silently skip.
 */
@Injectable()
export class FiscalCatalogSeeder implements OnApplicationBootstrap {
  private readonly logger = new Logger(FiscalCatalogSeeder.name);

  constructor(
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: FiscalTransactionalConnection,
    private readonly getTaxGroupsHandler: FiscalGetTaxGroupsHandler,
    private readonly createTaxGroupHandler: FiscalCreateTaxGroupHandler,
    private readonly createPositionHandler: FiscalCreatePositionHandler,
    private readonly createTaxHandler: FiscalCreateTaxHandler,
    private readonly createTaxPositionHandler: FiscalCreateTaxPositionHandler,
    @Inject(FISCAL_GEOGRAPHY_READER)
    private readonly geographyReader: IFiscalGeographyReader,
  ) {}

  @WithSystemContext('fiscal.seeder')
  async onApplicationBootstrap(): Promise<void> {
    const existingTaxGroups = await this.getTaxGroupsHandler.main({
      limit: 1,
    } satisfies QueryStatement);

    if (existingTaxGroups.length > 0) {
      this.logger.log(
        'Fiscal catalog already present (at least one FiscalTaxGroup exists) — skipping the default-catalog seed.',
      );
      return;
    }

    // Resolve every country/region BEFORE the first write: a missing one fails boot naming
    // it, with nothing written yet.
    const countryIdByIso = await this.resolveCountries();
    const administrativeAreaLevel1IdByCode = await this.resolveAdministrativeAreas();

    await this.db.transaction(async (tx) => {
      const handlerMeta: HandlerMeta = {
        timezone: process.env.TZ,
        repositoryOptions: { transaction: tx },
      };

      const taxGroupIdByCode = await this.createTaxGroups(handlerMeta);
      const positionIdByCode = await this.createPositions(handlerMeta);
      await this.createTaxesAndPivot(
        taxGroupIdByCode,
        positionIdByCode,
        countryIdByIso,
        administrativeAreaLevel1IdByCode,
        handlerMeta,
      );
    });

    this.logger.log(
      `Seeded the default fiscal catalog: ${FISCAL_CATALOG_TAX_GROUPS.length} tax groups, ` +
        `${FISCAL_CATALOG_POSITIONS.length} positions, ${FISCAL_CATALOG_TAXES.length} taxes.`,
    );
  }

  private async resolveCountries(): Promise<Map<string, string>> {
    const isoCodes = new Set(FISCAL_CATALOG_TAXES.map((tax) => tax.countryIso3166Alpha2));
    const idByIso = new Map<string, string>();

    for (const iso of isoCodes) {
      const country = await this.geographyReader.findCountryByIso3166Alpha2(iso);
      if (!country) {
        throw new Error(
          `FiscalCatalogSeeder: country "${iso}" was not found in the common catalog. ` +
            `Seed common/country before the fiscal catalog boots.`,
        );
      }
      idByIso.set(iso, country.id);
    }

    return idByIso;
  }

  private async resolveAdministrativeAreas(): Promise<Map<string, string>> {
    const codes = new Set(
      FISCAL_CATALOG_TAXES.map((tax) => tax.administrativeAreaLevel1Code).filter(
        (code): code is string => Boolean(code),
      ),
    );
    const idByCode = new Map<string, string>();

    for (const code of codes) {
      const area = await this.geographyReader.findAdministrativeAreaLevel1ByCode(code);
      if (!area) {
        throw new Error(
          `FiscalCatalogSeeder: administrative area "${code}" was not found in the common catalog. ` +
            `Seed common/administrative-area-level-1 before the fiscal catalog boots.`,
        );
      }
      idByCode.set(code, area.id);
    }

    return idByCode;
  }

  private async createTaxGroups(handlerMeta: HandlerMeta): Promise<Map<string, string>> {
    const idByCode = new Map<string, string>();

    for (const group of FISCAL_CATALOG_TAX_GROUPS) {
      await this.createTaxGroupHandler.main(
        { id: group.id, code: group.code, name: group.name, isActive: true },
        handlerMeta,
      );
      idByCode.set(group.code, group.id);
    }

    return idByCode;
  }

  private async createPositions(handlerMeta: HandlerMeta): Promise<Map<string, string>> {
    const idByCode = new Map<string, string>();

    for (const position of FISCAL_CATALOG_POSITIONS) {
      await this.createPositionHandler.main(
        {
          id: position.id,
          code: position.code,
          name: position.name,
          description: position.description,
          isActive: true,
        },
        handlerMeta,
      );
      idByCode.set(position.code, position.id);
    }

    return idByCode;
  }

  private async createTaxesAndPivot(
    taxGroupIdByCode: Map<string, string>,
    positionIdByCode: Map<string, string>,
    countryIdByIso: Map<string, string>,
    administrativeAreaLevel1IdByCode: Map<string, string>,
    handlerMeta: HandlerMeta,
  ): Promise<void> {
    for (const tax of FISCAL_CATALOG_TAXES) {
      const taxGroupId = taxGroupIdByCode.get(tax.groupCode);
      if (!taxGroupId) {
        throw new Error(
          `FiscalCatalogSeeder: seed data references unknown tax group code "${tax.groupCode}" for tax "${tax.code}".`,
        );
      }

      const countryId = countryIdByIso.get(tax.countryIso3166Alpha2);
      if (!countryId) {
        throw new Error(
          `FiscalCatalogSeeder: country "${tax.countryIso3166Alpha2}" was resolved but is missing from the cache for tax "${tax.code}".`,
        );
      }

      const administrativeAreaLevel1Id = tax.administrativeAreaLevel1Code
        ? administrativeAreaLevel1IdByCode.get(tax.administrativeAreaLevel1Code)
        : undefined;

      await this.createTaxHandler.main(
        {
          id: tax.id,
          code: tax.code,
          name: tax.name,
          percentage: tax.percentage,
          taxGroupId,
          category: tax.category,
          scope: tax.scope,
          countryId,
          administrativeAreaLevel1Id,
          isActive: true,
        },
        handlerMeta,
      );

      for (const positionCode of tax.positionCodes) {
        const positionId = positionIdByCode.get(positionCode);
        if (!positionId) {
          throw new Error(
            `FiscalCatalogSeeder: seed data references unknown fiscal position code "${positionCode}" for tax "${tax.code}".`,
          );
        }

        await this.createTaxPositionHandler.main({ taxId: tax.id, positionId }, handlerMeta);
      }
    }
  }
}
