/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice.aurora.yaml
 */
import { BillerInvoice, BillerUpdateInvoiceByIdInput } from '@api/graphql';
import { BillerFindInvoiceByIdService } from '@app/biller/invoice/application/find/biller-find-invoice-by-id.service';
import { BillerUpdateInvoiceByIdService } from '@app/biller/invoice/application/update/biller-update-invoice-by-id.service';
import { BillerInvoiceFieldSchema } from '@app/biller/invoice/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerUpdateInvoiceByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: BillerUpdateInvoiceByIdService,
    private readonly findByIdService: BillerFindInvoiceByIdService,
  ) {}

  @EmitEvent('biller.invoice.updated')
  @ApplySchema({ schema: BillerInvoiceFieldSchema, operation: 'update' })
  async main(
    payload: BillerUpdateInvoiceByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerInvoice> {
    const invoice = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!invoice) {
      throw new NotFoundException(`BillerInvoice with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, invoice);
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
