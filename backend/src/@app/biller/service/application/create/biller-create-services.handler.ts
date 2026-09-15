/**
 * @aurora-catalyst-generated
 * @source cliter/biller/service.aurora.yaml
 */
import { BillerCreateServiceInput } from '@api/graphql';
import { BillerCreateServicesService } from '@app/biller/service/application/create/biller-create-services.service';
import { BillerServiceFieldSchema } from '@app/biller/service/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerCreateServicesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BillerCreateServicesService,
  ) {}

  @EmitEvent('biller.service.created', { returnInputPayload: true })
  @ApplySchema({ schema: BillerServiceFieldSchema, operation: 'create' })
  async main(payload: BillerCreateServiceInput[], handlerMeta?: HandlerMeta): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
