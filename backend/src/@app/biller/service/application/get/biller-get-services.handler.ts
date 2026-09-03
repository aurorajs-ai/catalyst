/**
 * @aurora-catalyst-generated
 * @source cliter/biller/service.aurora.yaml
 */
import { BillerService } from '@api/graphql';
import { BillerGetServicesService } from '@app/biller/service/application/get/biller-get-services.service';
import { BillerServiceFieldSchema } from '@app/biller/service/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerGetServicesHandler {
  constructor(private readonly getService: BillerGetServicesService) {}

  @Format(BillerServiceFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerService[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
