/**
 * @aurora-catalyst-generated
 * @source cliter/biller/remittance.aurora.yaml
 */
import { BillerRemittance } from '@api/graphql';
import { BillerDeleteRemittanceByIdService } from '@app/biller/remittance/application/delete/biller-delete-remittance-by-id.service';
import { BillerFindRemittanceByIdService } from '@app/biller/remittance/application/find/biller-find-remittance-by-id.service';
import { BillerRemittanceFieldSchema } from '@app/biller/remittance/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerDeleteRemittanceByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: BillerDeleteRemittanceByIdService,
    private readonly findByIdService: BillerFindRemittanceByIdService,
  ) {}

  @EmitEvent('biller.remittance.deleted')
  @Format(BillerRemittanceFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerRemittance> {
    const remittance = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!remittance) {
      throw new NotFoundException(`BillerRemittance with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return remittance;
  }
}
