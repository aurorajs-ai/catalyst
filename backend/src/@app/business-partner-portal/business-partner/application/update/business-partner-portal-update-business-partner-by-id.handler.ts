/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner.module.yaml
 *
 * MANUALLY MAINTAINED BLOCK (design D4 — atomic IamTenant sync on update;
 * add-bpp-iam-provisioning, task 3.2). Mirrors HubCreateAppHandler's
 * transaction pattern. `payload.tenant` (task 3.1's `extend input`) is
 * transient and stripped from the Obj.diff comparison via
 * `splitBusinessPartnerUpdatePayload` so the diff only tracks real
 * business-partner columns. Syncs name/code/isActive on the child tenant
 * (group-3 follow-up: initially name-only, widened once IIamTenantWriter
 * grew a generic `update` method).
 *
 * Security-gate follow-up (F2): `splitBusinessPartnerUpdatePayload` ALSO
 * strips `tenantId` from `corePayload` — it is bound to the provisioned
 * child tenant and must never be client-editable via this mutation. A
 * client-sent `tenantId` is silently ignored (never diffed, never persisted).
 */
import {
  BusinessPartnerPortalBusinessPartner,
  BusinessPartnerPortalUpdateBusinessPartnerByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindBusinessPartnerByIdService } from '@app/business-partner-portal/business-partner/application/find/business-partner-portal-find-business-partner-by-id.service.js';
import { BusinessPartnerPortalUpdateBusinessPartnerByIdService } from '@app/business-partner-portal/business-partner/application/update/business-partner-portal-update-business-partner-by-id.service.js';
import { BusinessPartnerPortalBusinessPartnerFieldSchema } from '@app/business-partner-portal/business-partner/domain/index.js';
import { businessPartnerPortalTinKeysColumn } from '@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-tin-keys.function.js';
import { BusinessPartnerPortalIamProvisioningService } from '@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.js';
import {
  ApplySchema,
  DRIZZLE_CONNECTION,
  EmitEvent,
  HandlerMeta,
  Obj,
  QueryStatement,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

interface BppTransactionalConnection {
  transaction<T>(callback: (tx: unknown) => Promise<T>): Promise<T>;
}

@Injectable()
export class BusinessPartnerPortalUpdateBusinessPartnerByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: BusinessPartnerPortalUpdateBusinessPartnerByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindBusinessPartnerByIdService,
    /* #region customizations */
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: BppTransactionalConnection,
    private readonly provisioning: BusinessPartnerPortalIamProvisioningService,
    /* #endregion customizations */
  ) {}

  @EmitEvent('businessPartnerPortal.businessPartner.updated')
  @ApplySchema({ schema: BusinessPartnerPortalBusinessPartnerFieldSchema, operation: 'update' })
  async main(
    payload: BusinessPartnerPortalUpdateBusinessPartnerByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalBusinessPartner> {
    /* #region customizations */
    const findConstraint: QueryStatement = {
      ...constraint,
      relations: { ...constraint?.relations, tenant: true },
    };
    const businessPartner = await this.findByIdService.main(
      payload.id,
      findConstraint,
      handlerMeta,
    );
    /* #endregion customizations */

    if (!businessPartner) {
      throw new NotFoundException(
        `BusinessPartnerPortalBusinessPartner with id: ${payload.id}, not found`,
      );
    }

    /* #region customizations */
    // F2: tenantId is stripped here too — bound to the provisioned child
    // tenant, never client-editable via this mutation.
    const { tenant, corePayload } = this.provisioning.splitBusinessPartnerUpdatePayload(payload);
    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(corePayload, businessPartner);
    // `tinKeys` is system-computed (readOnly) from the resulting tin; written only when it differs.
    const tinKeys = businessPartnerPortalTinKeysColumn(
      corePayload.tin !== undefined ? corePayload.tin : businessPartner.tin,
    );
    const tinKeysToUpdate =
      JSON.stringify(tinKeys) === JSON.stringify(businessPartner.tinKeys ?? null)
        ? {}
        : { tinKeys };

    await this.db.transaction(async (t) => {
      const txMeta: HandlerMeta = {
        ...handlerMeta,
        timezone: handlerMeta?.timezone ?? process.env.TZ,
        repositoryOptions: {
          ...handlerMeta?.repositoryOptions,
          transaction: t,
        },
      };

      // Sync name/code/isActive when the caller edited the `tenant` group.
      if (tenant) {
        await this.provisioning.syncTenantForBusinessPartnerUpdate(
          businessPartner.tenantId,
          {
            name: businessPartner.tenant?.name ?? '',
            code: businessPartner.tenant?.code,
            isActive: businessPartner.tenant?.isActive,
          },
          tenant,
          txMeta.repositoryOptions ?? {},
        );
      }

      await this.updateByIdService.main(
        {
          ...dataToUpdate,
          ...tinKeysToUpdate,
          id: payload.id,
        },
        constraint,
        txMeta,
      );
    });
    /* #endregion customizations */

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
