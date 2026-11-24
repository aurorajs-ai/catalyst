/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner.module.yaml
 *
 * MANUALLY MAINTAINED BLOCK (design D4/D6 — atomic cascade deprovisioning on
 * delete; add-bpp-iam-provisioning, task 3.2). Mirrors HubDeleteAppByIdHandler
 * (@app/hub/app/application/delete/hub-delete-app-by-id.handler.ts): the
 * BusinessPartner is read BEFORE the transaction opens (fail fast on
 * NotFound), then inside the transaction the contacts' accounts are
 * deprovisioned and the child IamTenant deleted (leaf-first, delegated to
 * BusinessPartnerPortalIamProvisioningService.deprovisionForBusinessPartnerDelete),
 * and ONLY THEN the BusinessPartner itself is deleted — asymmetric vs the
 * legacy behavior (which left the tenant orphaned), per design D6.
 *
 * Security-gate follow-up (F2): the initial find eager-loads the `tenant`
 * relation so `businessPartner.tenant?.parentId` can be verified by the
 * service against the resolved BPP parent tenant BEFORE the tenant is ever
 * deleted — refuses a delete when the tenant isn't actually this partner's
 * BPP-provisioned child.
 */
import { BusinessPartnerPortalBusinessPartner } from '@api/graphql.js';
import { BusinessPartnerPortalDeleteBusinessPartnerByIdService } from '@app/business-partner-portal/business-partner/application/delete/business-partner-portal-delete-business-partner-by-id.service.js';
import { BusinessPartnerPortalFindBusinessPartnerByIdService } from '@app/business-partner-portal/business-partner/application/find/business-partner-portal-find-business-partner-by-id.service.js';
import { BusinessPartnerPortalBusinessPartnerFieldSchema } from '@app/business-partner-portal/business-partner/domain/index.js';
import { BusinessPartnerPortalIamProvisioningService } from '@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.js';
import {
  DRIZZLE_CONNECTION,
  EmitEvent,
  Format,
  HandlerMeta,
  QueryStatement,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

interface BppTransactionalConnection {
  transaction<T>(callback: (tx: unknown) => Promise<T>): Promise<T>;
}

@Injectable()
export class BusinessPartnerPortalDeleteBusinessPartnerByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: BusinessPartnerPortalDeleteBusinessPartnerByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindBusinessPartnerByIdService,
    /* #region customizations */
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: BppTransactionalConnection,
    private readonly provisioning: BusinessPartnerPortalIamProvisioningService,
    /* #endregion customizations */
  ) {}

  @EmitEvent('businessPartnerPortal.businessPartner.deleted')
  @Format(BusinessPartnerPortalBusinessPartnerFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalBusinessPartner> {
    /* #region customizations */
    const findConstraint: QueryStatement = {
      ...constraint,
      relations: { ...constraint?.relations, tenant: true },
    };
    /* #endregion customizations */
    const businessPartner = await this.findByIdService.main(id, findConstraint, handlerMeta);

    if (!businessPartner) {
      throw new NotFoundException(`BusinessPartnerPortalBusinessPartner with id: ${id}, not found`);
    }

    /* #region customizations */
    await this.db.transaction(async (t) => {
      const txMeta: HandlerMeta = {
        ...handlerMeta,
        timezone: handlerMeta?.timezone ?? process.env.TZ,
        repositoryOptions: {
          ...handlerMeta?.repositoryOptions,
          transaction: t,
        },
      };

      // 1. Leaf-first cascade: deprovision every contact's account, then the
      //    child IamTenant (D6). F2: tenantParentId is verified by the
      //    service before the tenant is ever deleted.
      await this.provisioning.deprovisionForBusinessPartnerDelete(
        id,
        businessPartner.tenantId,
        businessPartner.tenant?.parentId,
        txMeta.repositoryOptions ?? {},
      );

      // 2. Delete the BusinessPartner itself last (joins the same transaction).
      await this.deleteByIdService.main(id, constraint, txMeta);
    });
    /* #endregion customizations */

    return businessPartner;
  }
}
