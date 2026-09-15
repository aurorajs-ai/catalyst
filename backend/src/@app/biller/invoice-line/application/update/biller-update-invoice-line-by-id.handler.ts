/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice-line.aurora.yaml
 */
import { BillerInvoiceLine, BillerUpdateInvoiceLineByIdInput } from '@api/graphql';
import { BillerFindInvoiceLineByIdService } from '@app/biller/invoice-line/application/find/biller-find-invoice-line-by-id.service';
import { BillerUpdateInvoiceLineByIdService } from '@app/biller/invoice-line/application/update/biller-update-invoice-line-by-id.service';
import { BillerInvoiceLineFieldSchema } from '@app/biller/invoice-line/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerUpdateInvoiceLineByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: BillerUpdateInvoiceLineByIdService,
    private readonly findByIdService: BillerFindInvoiceLineByIdService,
  ) {}

  @EmitEvent('biller.invoiceLine.updated')
  @ApplySchema({ schema: BillerInvoiceLineFieldSchema, operation: 'update' })
  async main(
    payload: BillerUpdateInvoiceLineByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerInvoiceLine> {
    const invoiceLine = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!invoiceLine) {
      throw new NotFoundException(`BillerInvoiceLine with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, invoiceLine);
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
