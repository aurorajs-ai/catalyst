import {
  BusinessPartnerPortalCreatePaymentMethodHandler,
  BusinessPartnerPortalGetPaymentMethodsHandler,
} from '@app/business-partner-portal/payment-method/index.js';
import {
  DRIZZLE_CONNECTION,
  type HandlerMeta,
  type QueryStatement,
  WithSystemContext,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';

import { BUSINESS_PARTNER_PORTAL_PAYMENT_METHOD_CATALOG } from './business-partner-portal-payment-method-catalog-seed.data.js';

/**
 * Minimal transaction-opening surface of the Drizzle connection this seeder needs (kept
 * structural, like `FiscalCatalogSeeder`, so unit tests mock it without a live Postgres). The
 * callback-scoped `tx` handle travels through every write call's
 * `handlerMeta.repositoryOptions.transaction`.
 */
interface BusinessPartnerPortalTransactionalConnection {
  transaction<T>(callback: (tx: unknown) => Promise<T>): Promise<T>;
}

/**
 * Boot-time seed of the default payment-method catalog — see
 * `blueprint/business-partner-portal/CONTEXT.md` for what it includes and deliberately leaves out.
 *
 * Seeds ONLY on an EMPTY installation: if any `PaymentMethod` row exists
 * (`BusinessPartnerPortalGetPaymentMethodsHandler.main({ limit: 1 })`) it creates nothing and
 * logs one line. After the first seed the installation owns the data: a row it deletes or
 * renames stays that way, and a future addition to the default list does not reach it.
 *
 * All writes run inside ONE Drizzle transaction, so a failure partway through leaves the table
 * EMPTY and the next boot retries cleanly instead of leaving a partial catalog the empty-gate
 * would then silently skip.
 */
@Injectable()
export class BusinessPartnerPortalPaymentMethodCatalogSeeder implements OnApplicationBootstrap {
  private readonly logger = new Logger(BusinessPartnerPortalPaymentMethodCatalogSeeder.name);

  constructor(
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: BusinessPartnerPortalTransactionalConnection,
    private readonly getPaymentMethodsHandler: BusinessPartnerPortalGetPaymentMethodsHandler,
    private readonly createPaymentMethodHandler: BusinessPartnerPortalCreatePaymentMethodHandler,
  ) {}

  @WithSystemContext('business-partner-portal.seeder')
  async onApplicationBootstrap(): Promise<void> {
    const existingPaymentMethods = await this.getPaymentMethodsHandler.main({
      limit: 1,
    } satisfies QueryStatement);

    if (existingPaymentMethods.length > 0) {
      this.logger.log(
        'Payment-method catalog already present (at least one PaymentMethod exists) — skipping the default-catalog seed.',
      );
      return;
    }

    await this.db.transaction(async (tx) => {
      const handlerMeta: HandlerMeta = {
        timezone: process.env.TZ,
        repositoryOptions: { transaction: tx },
      };

      for (const paymentMethod of BUSINESS_PARTNER_PORTAL_PAYMENT_METHOD_CATALOG) {
        await this.createPaymentMethodHandler.main(
          { ...paymentMethod, isActive: true },
          handlerMeta,
        );
      }
    });

    this.logger.log(
      `Seeded the default payment-method catalog: ${BUSINESS_PARTNER_PORTAL_PAYMENT_METHOD_CATALOG.length} payment methods.`,
    );
  }
}
