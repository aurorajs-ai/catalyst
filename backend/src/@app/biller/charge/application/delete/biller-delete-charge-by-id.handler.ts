/**
 * @aurora-catalyst-generated
 * @source cliter/biller/charge.aurora.yaml
 */
import { BillerCharge } from '@api/graphql';
import { BillerDeleteChargeByIdService } from '@app/biller/charge/application/delete/biller-delete-charge-by-id.service';
import { BillerFindChargeByIdService } from '@app/biller/charge/application/find/biller-find-charge-by-id.service';
import { BillerChargeFieldSchema } from '@app/biller/charge/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerDeleteChargeByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: BillerDeleteChargeByIdService,
    private readonly findByIdService: BillerFindChargeByIdService,
  ) {}

  @EmitEvent('biller.charge.deleted')
  @Format(BillerChargeFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerCharge> {
    const charge = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!charge) {
      throw new NotFoundException(`BillerCharge with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return charge;
  }
}
