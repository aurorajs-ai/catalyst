/**
 * @aurora-catalyst-generated
 * @source cliter/biller/service.aurora.yaml
 */
import { BillerService, BillerUpdateServicesInput } from '@api/graphql';
import { BillerGetServicesService } from '@app/biller/service/application/get/biller-get-services.service';
import { BillerUpdateServicesService } from '@app/biller/service/application/update/biller-update-services.service';
import { BillerServiceFieldSchema } from '@app/biller/service/domain';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerUpdateServicesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: BillerUpdateServicesService,
    private readonly getService: BillerGetServicesService,
  ) {}

  @EmitEvent('biller.service.updated')
  @ApplySchema({ schema: BillerServiceFieldSchema, operation: 'update' })
  async main(
    payload: BillerUpdateServicesInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerService[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
