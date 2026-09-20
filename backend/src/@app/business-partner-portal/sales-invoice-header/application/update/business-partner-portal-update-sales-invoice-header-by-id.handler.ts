/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/sales-invoice-header.aurora.yaml
 */
import {
  BusinessPartnerPortalSalesInvoiceHeader,
  BusinessPartnerPortalUpdateSalesInvoiceHeaderByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindSalesInvoiceHeaderByIdService } from '@app/business-partner-portal/sales-invoice-header/application/find/business-partner-portal-find-sales-invoice-header-by-id.service.js';
import { BusinessPartnerPortalUpdateSalesInvoiceHeaderByIdService } from '@app/business-partner-portal/sales-invoice-header/application/update/business-partner-portal-update-sales-invoice-header-by-id.service.js';
import { BusinessPartnerPortalSalesInvoiceHeaderFieldSchema } from '@app/business-partner-portal/sales-invoice-header/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalUpdateSalesInvoiceHeaderByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: BusinessPartnerPortalUpdateSalesInvoiceHeaderByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindSalesInvoiceHeaderByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.salesInvoiceHeader.updated')
  @ApplySchema({ schema: BusinessPartnerPortalSalesInvoiceHeaderFieldSchema, operation: 'update' })
  async main(
    payload: BusinessPartnerPortalUpdateSalesInvoiceHeaderByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalSalesInvoiceHeader> {
    const salesInvoiceHeader = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!salesInvoiceHeader) {
      throw new NotFoundException(
        `BusinessPartnerPortalSalesInvoiceHeader with id: ${payload.id}, not found`,
      );
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, salesInvoiceHeader);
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
