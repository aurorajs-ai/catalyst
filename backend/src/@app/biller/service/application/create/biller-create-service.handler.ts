/**
 * @aurora-catalyst-generated
 * @source cliter/biller/service.aurora.yaml
 */
import { BillerCreateServiceInput, BillerService } from '@api/graphql';
import { BillerCreateServiceService } from '@app/biller/service/application/create/biller-create-service.service';
import { BillerFindServiceByIdService } from '@app/biller/service/application/find/biller-find-service-by-id.service';
import { BillerServiceFieldSchema } from '@app/biller/service/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerCreateServiceHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BillerCreateServiceService,
    private readonly findByIdService: BillerFindServiceByIdService,
  ) {}

  @EmitEvent('biller.service.created')
  @ApplySchema({ schema: BillerServiceFieldSchema, operation: 'create' })
  async main(payload: BillerCreateServiceInput, handlerMeta?: HandlerMeta): Promise<BillerService> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
