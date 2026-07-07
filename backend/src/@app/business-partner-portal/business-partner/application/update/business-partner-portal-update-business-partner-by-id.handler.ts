/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/business-partner.aurora.yaml
 */
import {
  BusinessPartnerPortalBusinessPartner,
  BusinessPartnerPortalUpdateBusinessPartnerByIdInput,
} from '@api/graphql';
import {
  BusinessPartnerPortalFindBusinessPartnerByIdService,
  BusinessPartnerPortalUpdateBusinessPartnerByIdService,
} from '@app/business-partner-portal/business-partner';
import { BusinessPartnerPortalBusinessPartnerFieldSchema } from '@app/business-partner-portal/business-partner/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalUpdateBusinessPartnerByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: BusinessPartnerPortalUpdateBusinessPartnerByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindBusinessPartnerByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.businessPartner.updated')
  @ApplySchema(BusinessPartnerPortalBusinessPartnerFieldSchema)
  async main(
    payload: BusinessPartnerPortalUpdateBusinessPartnerByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalBusinessPartner> {
    const businessPartner = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!businessPartner) {
      throw new NotFoundException(
        `BusinessPartnerPortalBusinessPartner with id: ${payload.id}, not found`,
      );
    }

    const dataToUpdate = Obj.diff(payload, businessPartner);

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
