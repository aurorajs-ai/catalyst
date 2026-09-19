/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/partner-contact.aurora.yaml
 */
import {
  BusinessPartnerPortalPartnerContact,
  BusinessPartnerPortalUpdatePartnerContactsInput,
  IamAccount,
} from '@api/graphql.js';
import { BusinessPartnerPortalGetPartnerContactsService } from '@app/business-partner-portal/partner-contact/application/get/business-partner-portal-get-partner-contacts.service.js';
import { BusinessPartnerPortalUpdatePartnerContactsService } from '@app/business-partner-portal/partner-contact/application/update/business-partner-portal-update-partner-contacts.service.js';
import { BusinessPartnerPortalPartnerContactFieldSchema } from '@app/business-partner-portal/partner-contact/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { ConflictException, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalUpdatePartnerContactsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: BusinessPartnerPortalUpdatePartnerContactsService,
    private readonly getService: BusinessPartnerPortalGetPartnerContactsService,
  ) {}

  @EmitEvent('businessPartnerPortal.partnerContact.updated')
  @ApplySchema({ schema: BusinessPartnerPortalPartnerContactFieldSchema, operation: 'update' })
  async main(
    payload: BusinessPartnerPortalUpdatePartnerContactsInput,
    account: IamAccount,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPartnerContact[]> {
    /* #region reject businessPartnerId on bulk updates */
    // A bulk update has no single "existing" contact to resolve the effective target partner
    // against (the by-id path's D7 guard does that per row) — the rows a bulk query matches can
    // span multiple partners, so there is no single target to check. No legitimate flow moves
    // contacts in bulk today, so the payload is rejected outright rather than resolved per row —
    // mirrors IamUpdateAccountsHandler's `hasAddChildTenants` bulk rejection.
    if ('businessPartnerId' in payload) {
      throw new ConflictException({
        message:
          'businessPartnerId cannot be changed through a bulk update — update the contact individually',
        translation: 'businessPartnerPortal.error.businessPartnerIdBulkNotAllowed',
      });
    }
    /* #endregion */

    /* #region reject provisioning-owned properties on bulk updates */
    // Same "no single previous contact" reason as businessPartnerId above, applied to the
    // properties the IAM provisioning service owns or gates. This path writes straight to the
    // repository and never invokes that service, so it can run neither the `isUser` account
    // lifecycle (BR-BPP-003) nor the principal-uniqueness guard (BR-BPP-004). Persisting these
    // columns with no provisioning behind them is what lets a caller repoint a contact of its own
    // at an IamAccount this portal did not create for it. `tenantId` is the anchor the provenance
    // check compares the stored account against, so it must move only with provisioning too. The
    // individual update is the supported path; the rejection names the property so the caller
    // knows where to go.
    //
    // Presence of the KEY is what offends, not its value — a payload sending `accountId: null`
    // still asks this path to own a column it cannot own.
    const provisioningOwnedProperty = ['accountId', 'isUser', 'isPrincipal', 'tenantId'].find(
      (property) => property in payload,
    );

    if (provisioningOwnedProperty) {
      throw new ConflictException({
        message: `${provisioningOwnedProperty} cannot be changed through a bulk update — update the contact individually`,
        translation: 'businessPartnerPortal.error.provisioningOwnedPropertyBulkNotAllowed',
        placeholders: { property: provisioningOwnedProperty },
      });
    }
    /* #endregion */

    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
