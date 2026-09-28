/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax.aurora.yaml
 */
import { BusinessPartnerPortalTax, BusinessPartnerPortalUpdateTaxByIdInput } from '@api/graphql.js';
import { BusinessPartnerPortalFindTaxByIdService } from '@app/business-partner-portal/tax/application/find/business-partner-portal-find-tax-by-id.service.js';
import { BusinessPartnerPortalUpdateTaxByIdService } from '@app/business-partner-portal/tax/application/update/business-partner-portal-update-tax-by-id.service.js';
import { BusinessPartnerPortalTaxFieldSchema } from '@app/business-partner-portal/tax/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalUpdateTaxByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: BusinessPartnerPortalUpdateTaxByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindTaxByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.tax.updated')
  @ApplySchema({ schema: BusinessPartnerPortalTaxFieldSchema, operation: 'update' })
  async main(
    payload: BusinessPartnerPortalUpdateTaxByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalTax> {
    const tax = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!tax) {
      throw new NotFoundException(`BusinessPartnerPortalTax with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, tax);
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
