/**
 * @aurora-catalyst-generated
 * @source cliter/biller/service.aurora.yaml
 */
import { BillerService } from '@api/graphql';
import { BillerDeleteServiceByIdService } from '@app/biller/service/application/delete/biller-delete-service-by-id.service';
import { BillerFindServiceByIdService } from '@app/biller/service/application/find/biller-find-service-by-id.service';
import { BillerServiceFieldSchema } from '@app/biller/service/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerDeleteServiceByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: BillerDeleteServiceByIdService,
    private readonly findByIdService: BillerFindServiceByIdService,
  ) {}

  @EmitEvent('biller.service.deleted')
  @Format(BillerServiceFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerService> {
    const service = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!service) {
      throw new NotFoundException(`BillerService with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return service;
  }
}
