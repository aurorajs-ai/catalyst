/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/partner-contact.aurora.yaml
 */
import { BusinessPartnerPortalUpdatePartnerContactByIdDto } from '@api/business-partner-portal/partner-contact/index.js';
import { BusinessPartnerPortalUpdatePartnerContactByIdInput, IamAccount } from '@api/graphql.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDeleteByIdPartnerContactTenantHandler {
  // TODO: inject services needed for this operation
  constructor() {}

  async main(
    payload:
      | BusinessPartnerPortalUpdatePartnerContactByIdInput
      | BusinessPartnerPortalUpdatePartnerContactByIdDto,
    account: IamAccount,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    // TODO: implement business logic
    return true;
  }
}
