/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/supplier-document.module.yaml
 */
import {
  BusinessPartnerPortalSupplierDocument,
  BusinessPartnerPortalUploadFilesSupplierDocumentTenantInput,
  IamAccount,
} from '@api/graphql.js';
import { BusinessPartnerPortalUploadFilesSupplierDocumentTenantHandler } from '@app/business-partner-portal/supplier-document/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { BadRequestException } from '@nestjs/common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

import { businessPartnerPortalMapResolverFilesWithStream } from '../shared/index.js';

/**
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - @CurrentAccount() param decorator — forwarded to handlerMeta.currentAccount.
 *    The handler derives businessPartnerId/tenantId from the caller's linked
 *    partner-contact; it is NEVER read from the payload (mirrors
 *    business-partner-portal-create-partner-contact.resolver.ts).
 *  - @Auth('businessPartnerPortal.tenantSupplierDocument.create') — the portal's own permission,
 *    separate from the admin `businessPartnerPortal.supplierDocument.*` set. The admin resolver
 *    (`.supplierDocument.create`) trusts a client-supplied businessPartnerId/tenantId; sharing a
 *    permission between both transports would let any supplier holding the tenant permission also
 *    call the admin endpoint and forge cross-tenant documents. `.supplierDocument.update` stays
 *    admin-only (validate / reject / recover / update).
 */
@Resolver()
@Auth('businessPartnerPortal.tenantSupplierDocument.create')
export class BusinessPartnerPortalUploadFilesSupplierDocumentTenantResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalUploadFilesSupplierDocumentTenantHandler,
  ) {}

  @Mutation('businessPartnerPortalUploadFilesSupplierDocumentTenant')
  async main(
    @CurrentAccount() currentAccount: IamAccount,
    @Args('payload') payload: BusinessPartnerPortalUploadFilesSupplierDocumentTenantInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalSupplierDocument> {
    // Fail fast on the wrong file count BEFORE resolving any Upload promise
    // into a stream — cheaper than rejecting after every stream is opened,
    // and the handler re-asserts this invariant as its own guard.
    if (payload.files.length !== 1) {
      throw new BadRequestException(
        'BusinessPartnerPortalSupplierDocument accepts exactly one file per upload.',
      );
    }

    // Resolve each Upload promise into a readable stream before calling the
    // storage port (mirrors storageAccountMapResolverFilesWithStream).
    const files = await businessPartnerPortalMapResolverFilesWithStream(payload.files);

    return await this.handler.main(
      { ...payload, files },
      {
        currentAccount,
        timezone,
        repositoryOptions: { auditing },
      },
    );
  }
}
