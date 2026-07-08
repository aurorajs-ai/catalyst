/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/supplier-document.aurora.yaml
 */
import {
  BusinessPartnerPortalSupplierDocument,
  BusinessPartnerPortalUploadFilesSupplierDocumentInput,
} from '@api/graphql';
import { BusinessPartnerPortalUploadFilesSupplierDocumentHandler } from '@app/business-partner-portal/supplier-document';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { BadRequestException } from '@nestjs/common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

import { businessPartnerPortalMapResolverFilesWithStream } from '../shared';

@Resolver()
@Auth('businessPartnerPortal.supplierDocument.create')
export class BusinessPartnerPortalUploadFilesSupplierDocumentResolver {
  constructor(private readonly handler: BusinessPartnerPortalUploadFilesSupplierDocumentHandler) {}

  @Mutation('businessPartnerPortalUploadFilesSupplierDocument')
  async main(
    @Args('payload') payload: BusinessPartnerPortalUploadFilesSupplierDocumentInput,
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
        timezone,
        repositoryOptions: { auditing },
      },
    );
  }
}
