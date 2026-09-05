/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-error.aurora.yaml
 */
import { BillerBillingRunError } from '@api/graphql';
import { BillerDeleteBillingRunErrorByIdService } from '@app/biller/billing-run-error/application/delete/biller-delete-billing-run-error-by-id.service';
import { BillerFindBillingRunErrorByIdService } from '@app/biller/billing-run-error/application/find/biller-find-billing-run-error-by-id.service';
import { BillerBillingRunErrorFieldSchema } from '@app/biller/billing-run-error/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerDeleteBillingRunErrorByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: BillerDeleteBillingRunErrorByIdService,
    private readonly findByIdService: BillerFindBillingRunErrorByIdService,
  ) {}

  @EmitEvent('biller.billingRunError.deleted')
  @Format(BillerBillingRunErrorFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerBillingRunError> {
    const billingRunError = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!billingRunError) {
      throw new NotFoundException(`BillerBillingRunError with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return billingRunError;
  }
}
