/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner.module.yaml
 *
 * MANUALLY MAINTAINED BLOCK (design D1/D4 — atomic IamTenant provisioning on
 * create; add-bpp-iam-provisioning, task 3.2). Mirrors HubCreateAppHandler's
 * transaction pattern (@app/hub/app/application/create/hub-create-app.handler.ts):
 * DRIZZLE_CONNECTION injected here, a callback-scoped Drizzle transaction
 * opened, and repositoryOptions.transaction threaded into every write so a
 * failed IamTenant provisioning rolls back the BusinessPartner create too.
 *
 * `payload.tenant` (task 3.1's `extend input` on
 * BusinessPartnerPortalCreateBusinessPartnerInput — see
 * business-partner-portal-business-partner-tenant.graphql) is transient: it
 * seeds the child IamTenant and is never itself a business-partner column.
 */
import {
  BusinessPartnerPortalBusinessPartner,
  BusinessPartnerPortalCreateBusinessPartnerInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreateBusinessPartnerService } from '@app/business-partner-portal/business-partner/application/create/business-partner-portal-create-business-partner.service.js';
import { BusinessPartnerPortalFindBusinessPartnerByIdService } from '@app/business-partner-portal/business-partner/application/find/business-partner-portal-find-business-partner-by-id.service.js';
import { BusinessPartnerPortalBusinessPartnerFieldSchema } from '@app/business-partner-portal/business-partner/domain/index.js';
import { businessPartnerPortalTinKeysColumn } from '@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-tin-keys.function.js';
import { BusinessPartnerPortalIamProvisioningService } from '@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.js';
import { ApplySchema, DRIZZLE_CONNECTION, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

/**
 * Minimal transaction-opening surface of the Drizzle connection this handler
 * needs (kept structural so unit tests could mock it without a live
 * Postgres — mirrors HubCreateAppHandler's HubTransactionalConnection).
 */
interface BppTransactionalConnection {
  transaction<T>(callback: (tx: unknown) => Promise<T>): Promise<T>;
}

@Injectable()
export class BusinessPartnerPortalCreateBusinessPartnerHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BusinessPartnerPortalCreateBusinessPartnerService,
    private readonly findByIdService: BusinessPartnerPortalFindBusinessPartnerByIdService,
    /* #region customizations */
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: BppTransactionalConnection,
    private readonly provisioning: BusinessPartnerPortalIamProvisioningService,
    /* #endregion customizations */
  ) {}

  @EmitEvent('businessPartnerPortal.businessPartner.created')
  @ApplySchema({ schema: BusinessPartnerPortalBusinessPartnerFieldSchema, operation: 'create' })
  async main(
    payload: BusinessPartnerPortalCreateBusinessPartnerInput,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalBusinessPartner> {
    /* #region customizations */
    const tenant = payload.tenant;

    await this.db.transaction(async (t) => {
      const txMeta: HandlerMeta = {
        ...handlerMeta,
        timezone: handlerMeta?.timezone ?? process.env.TZ,
        repositoryOptions: {
          ...handlerMeta?.repositoryOptions,
          transaction: t,
        },
      };

      // 1. Provision the child IamTenant and set payload.tenantId — BEFORE
      //    persisting the partner (D4). A throw here rolls back the TX.
      await this.provisioning.provisionTenantForBusinessPartnerCreate(
        payload,
        tenant,
        txMeta.repositoryOptions ?? {},
      );

      // 2. Persist the BusinessPartner (joins the same transaction).
      // `tinKeys` is system-computed (readOnly): the client never sends it.
      await this.createService.main(
        { ...payload, tinKeys: businessPartnerPortalTinKeysColumn(payload.tin) },
        txMeta,
      );
    });
    /* #endregion customizations */

    return await this.findByIdService.main(
      payload.id,
      /* #region customizations */
      { relations: { tenant: true } },
      /* #endregion customizations */
      handlerMeta,
    );
  }
}
