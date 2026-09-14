/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/partner-contact.aurora.yaml
 *
 * MANUALLY MAINTAINED BLOCK (design D6 — atomic account deprovisioning on
 * delete; add-bpp-iam-provisioning, task 3.3). Mirrors HubDeleteAppByIdHandler:
 * the PartnerContact is read BEFORE the transaction opens (fail fast on
 * NotFound); inside the transaction its IamAccount+IamUser (if any) is
 * deprovisioned leaf-first, THEN the PartnerContact itself is deleted.
 * `deprovisionAccountForPartnerContactDelete` does not need the caller's
 * IamAccount (no permission-escalation guard on delete). As of
 * add-tenant-scope-decorators the generator emits `account` as a structural,
 * positional parameter on every tenant-scoped endpoint regardless — accepted
 * here (unused) to match the resolver/controller signature, never forwarded
 * to the provisioning service.
 */
import { BusinessPartnerPortalPartnerContact, IamAccount } from '@api/graphql';
import { BusinessPartnerPortalDeletePartnerContactByIdService } from '@app/business-partner-portal/partner-contact/application/delete/business-partner-portal-delete-partner-contact-by-id.service';
import { BusinessPartnerPortalFindPartnerContactByIdService } from '@app/business-partner-portal/partner-contact/application/find/business-partner-portal-find-partner-contact-by-id.service';
import { BusinessPartnerPortalPartnerContactFieldSchema } from '@app/business-partner-portal/partner-contact/domain';
import { BusinessPartnerPortalIamProvisioningService } from '@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service';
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
export class BusinessPartnerPortalDeletePartnerContactByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: BusinessPartnerPortalDeletePartnerContactByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindPartnerContactByIdService,
    /* #region customizations */
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: BppTransactionalConnection,
    private readonly provisioning: BusinessPartnerPortalIamProvisioningService,
    /* #endregion customizations */
  ) {}

  @EmitEvent('businessPartnerPortal.partnerContact.deleted')
  @Format(BusinessPartnerPortalPartnerContactFieldSchema)
  async main(
    // Unused: deprovisionAccountForPartnerContactDelete needs no permission-
    // escalation guard on delete (see header comment). Kept because the
    // generator now emits `account` as a structural, positional parameter on
    // every tenant-scoped endpoint.
    _account: IamAccount,
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPartnerContact> {
    const partnerContact = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!partnerContact) {
      throw new NotFoundException(`BusinessPartnerPortalPartnerContact with id: ${id}, not found`);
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

      // 1. Deprovision the account (if any), leaf-first.
      await this.provisioning.deprovisionAccountForPartnerContactDelete(
        partnerContact,
        txMeta.repositoryOptions ?? {},
      );

      // 2. Delete the PartnerContact itself (joins the same transaction).
      await this.deleteByIdService.main(id, constraint, txMeta);
    });
    /* #endregion customizations */

    return partnerContact;
  }
}
