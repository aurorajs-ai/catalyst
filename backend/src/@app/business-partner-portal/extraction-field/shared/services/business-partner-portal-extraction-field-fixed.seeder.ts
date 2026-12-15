import {
  BusinessPartnerPortalCreateExtractionFieldsHandler,
  BusinessPartnerPortalGetExtractionFieldsHandler,
} from '@app/business-partner-portal/extraction-field/index.js';
import {
  DRIZZLE_CONNECTION,
  type HandlerMeta,
  type QueryStatement,
  WithSystemContext,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';

import { BUSINESS_PARTNER_PORTAL_EXTRACTION_FIELD_FIXED_SEED } from './business-partner-portal-extraction-field-fixed-seed.data.js';

/**
 * Minimal transaction-opening surface of the Drizzle connection this seeder needs (kept
 * structural, like `BusinessPartnerPortalPaymentMethodCatalogSeeder`, so unit tests mock it
 * without a live Postgres).
 */
interface BusinessPartnerPortalTransactionalConnection {
  transaction<T>(callback: (tx: unknown) => Promise<T>): Promise<T>;
}

/**
 * Boot-time seed of the FIXED rows of the extraction field dictionary — see
 * `blueprint/business-partner-portal/CONTEXT.md` for what they include and leave out.
 *
 * Seeds ONLY when no `FIXED` row exists. The gate reads `origin = FIXED` and nothing else: the
 * CUSTOM reconciliation runs in parallel at boot (one module's bootstrap hooks run together), and
 * a CUSTOM row it creates first must not suppress the seed. After the first seed the installation
 * owns the rows: a field the mapping starts reading later reaches it with the change that adds it.
 *
 * The 21 rows go in ONE `createBatch` inside ONE Drizzle transaction, so a failure leaves no
 * `FIXED` row and the next boot retries cleanly. A failure propagates and fails the boot.
 *
 * @rule BR-BPP-EXTRACTION-FIELD-003
 */
@Injectable()
export class BusinessPartnerPortalExtractionFieldFixedSeeder implements OnApplicationBootstrap {
  private readonly logger = new Logger(BusinessPartnerPortalExtractionFieldFixedSeeder.name);

  constructor(
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: BusinessPartnerPortalTransactionalConnection,
    private readonly getExtractionFieldsHandler: BusinessPartnerPortalGetExtractionFieldsHandler,
    private readonly createExtractionFieldsHandler: BusinessPartnerPortalCreateExtractionFieldsHandler,
  ) {}

  @WithSystemContext('business-partner-portal.seeder')
  async onApplicationBootstrap(): Promise<void> {
    const fixedRows = await this.getExtractionFieldsHandler.main({
      where: { origin: { eq: 'FIXED' } },
      limit: 1,
    } satisfies QueryStatement);

    if (fixedRows.length > 0) {
      this.logger.log(
        'Extraction field dictionary already seeded (a FIXED row exists) — skipping.',
      );
      return;
    }

    await this.db.transaction(async (tx) => {
      const handlerMeta: HandlerMeta = {
        timezone: process.env.TZ,
        repositoryOptions: { transaction: tx },
      };

      await this.createExtractionFieldsHandler.main(
        [...BUSINESS_PARTNER_PORTAL_EXTRACTION_FIELD_FIXED_SEED],
        handlerMeta,
      );
    });

    this.logger.log(
      `Seeded the extraction field dictionary: ${BUSINESS_PARTNER_PORTAL_EXTRACTION_FIELD_FIXED_SEED.length} FIXED fields.`,
    );
  }
}
