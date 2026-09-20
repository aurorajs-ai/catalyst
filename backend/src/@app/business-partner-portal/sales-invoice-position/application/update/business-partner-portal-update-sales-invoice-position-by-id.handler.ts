/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/sales-invoice-position.aurora.yaml
 */
import {
  BusinessPartnerPortalSalesInvoicePosition,
  BusinessPartnerPortalUpdateSalesInvoicePositionByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindSalesInvoicePositionByIdService } from '@app/business-partner-portal/sales-invoice-position/application/find/business-partner-portal-find-sales-invoice-position-by-id.service.js';
import { BusinessPartnerPortalUpdateSalesInvoicePositionByIdService } from '@app/business-partner-portal/sales-invoice-position/application/update/business-partner-portal-update-sales-invoice-position-by-id.service.js';
import { BusinessPartnerPortalSalesInvoicePositionFieldSchema } from '@app/business-partner-portal/sales-invoice-position/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalUpdateSalesInvoicePositionByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: BusinessPartnerPortalUpdateSalesInvoicePositionByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindSalesInvoicePositionByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.salesInvoicePosition.updated')
  @ApplySchema({
    schema: BusinessPartnerPortalSalesInvoicePositionFieldSchema,
    operation: 'update',
  })
  async main(
    payload: BusinessPartnerPortalUpdateSalesInvoicePositionByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalSalesInvoicePosition> {
    const salesInvoicePosition = await this.findByIdService.main(
      payload.id,
      constraint,
      handlerMeta,
    );

    if (!salesInvoicePosition) {
      throw new NotFoundException(
        `BusinessPartnerPortalSalesInvoicePosition with id: ${payload.id}, not found`,
      );
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, salesInvoicePosition);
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
