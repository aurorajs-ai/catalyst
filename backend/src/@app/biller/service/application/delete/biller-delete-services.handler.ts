/**
 * @aurora-catalyst-generated
 * @source cliter/biller/service.aurora.yaml
 */
import { BillerService } from '@api/graphql';
import { BillerDeleteServicesService } from '@app/biller/service/application/delete/biller-delete-services.service';
import { BillerGetServicesService } from '@app/biller/service/application/get/biller-get-services.service';
import { BillerServiceFieldSchema } from '@app/biller/service/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerDeleteServicesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: BillerDeleteServicesService,
    private readonly getService: BillerGetServicesService,
  ) {}

  @EmitEvent('biller.service.deleted')
  @Format(BillerServiceFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerService[]> {
    const services = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return services;
  }
}
