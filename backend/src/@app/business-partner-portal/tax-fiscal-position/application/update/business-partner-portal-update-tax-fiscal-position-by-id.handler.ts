/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-fiscal-position.aurora.yaml
 */
import {
  BusinessPartnerPortalTaxFiscalPosition,
  BusinessPartnerPortalUpdateTaxFiscalPositionByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindTaxFiscalPositionByIdService } from '@app/business-partner-portal/tax-fiscal-position/application/find/business-partner-portal-find-tax-fiscal-position-by-id.service.js';
import { BusinessPartnerPortalUpdateTaxFiscalPositionByIdService } from '@app/business-partner-portal/tax-fiscal-position/application/update/business-partner-portal-update-tax-fiscal-position-by-id.service.js';
import { BusinessPartnerPortalTaxFiscalPositionFieldSchema } from '@app/business-partner-portal/tax-fiscal-position/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalUpdateTaxFiscalPositionByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: BusinessPartnerPortalUpdateTaxFiscalPositionByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindTaxFiscalPositionByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.taxFiscalPosition.updated')
  @ApplySchema({ schema: BusinessPartnerPortalTaxFiscalPositionFieldSchema, operation: 'update' })
  async main(
    payload: BusinessPartnerPortalUpdateTaxFiscalPositionByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalTaxFiscalPosition> {
    const taxFiscalPosition = await this.findByIdService.main(
      payload.taxId,
      payload.fiscalPositionId,
      constraint,
      handlerMeta,
    );

    if (!taxFiscalPosition) {
      throw new NotFoundException(
        `BusinessPartnerPortalTaxFiscalPosition with taxId: ${payload.taxId}, fiscalPositionId: ${payload.fiscalPositionId}, not found`,
      );
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, taxFiscalPosition);
    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        taxId: payload.taxId,
        fiscalPositionId: payload.fiscalPositionId,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(
      payload.taxId,
      payload.fiscalPositionId,
      constraint,
      handlerMeta,
    );
  }
}
