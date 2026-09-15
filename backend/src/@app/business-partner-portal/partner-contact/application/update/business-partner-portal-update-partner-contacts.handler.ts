/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/partner-contact.aurora.yaml
 */
import {
  BusinessPartnerPortalPartnerContact,
  BusinessPartnerPortalUpdatePartnerContactsInput,
  IamAccount,
} from '@api/graphql';
import { BusinessPartnerPortalGetPartnerContactsService } from '@app/business-partner-portal/partner-contact/application/get/business-partner-portal-get-partner-contacts.service';
import { BusinessPartnerPortalUpdatePartnerContactsService } from '@app/business-partner-portal/partner-contact/application/update/business-partner-portal-update-partner-contacts.service';
import { BusinessPartnerPortalPartnerContactFieldSchema } from '@app/business-partner-portal/partner-contact/domain';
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

    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
