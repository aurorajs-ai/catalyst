/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-address.module.yaml
 */
import {
  BusinessPartnerPortalPartnerAddress,
  BusinessPartnerPortalUpdatePartnerAddressByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindPartnerAddressByIdService } from '@app/business-partner-portal/partner-address/application/find/business-partner-portal-find-partner-address-by-id.service.js';
import { BusinessPartnerPortalUpdatePartnerAddressByIdService } from '@app/business-partner-portal/partner-address/application/update/business-partner-portal-update-partner-address-by-id.service.js';
import { BusinessPartnerPortalPartnerAddressFieldSchema } from '@app/business-partner-portal/partner-address/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalUpdatePartnerAddressByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: BusinessPartnerPortalUpdatePartnerAddressByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindPartnerAddressByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.partnerAddress.updated')
  @ApplySchema({ schema: BusinessPartnerPortalPartnerAddressFieldSchema, operation: 'update' })
  async main(
    payload: BusinessPartnerPortalUpdatePartnerAddressByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPartnerAddress> {
    const partnerAddress = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!partnerAddress) {
      throw new NotFoundException(
        `BusinessPartnerPortalPartnerAddress with id: ${payload.id}, not found`,
      );
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, partnerAddress);
    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
