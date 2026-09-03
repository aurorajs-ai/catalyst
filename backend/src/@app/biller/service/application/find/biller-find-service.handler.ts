/**
 * @aurora-catalyst-generated
 * @source cliter/biller/service.aurora.yaml
 */
import { BillerService } from '@api/graphql';
import { BillerFindServiceService } from '@app/biller/service/application/find/biller-find-service.service';
import { BillerServiceFieldSchema } from '@app/biller/service/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BillerFindServiceHandler {
  constructor(private readonly findService: BillerFindServiceService) {}

  @Format(BillerServiceFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerService> {
    const service = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!service) {
      throw new NotFoundException(`BillerService not found`);
    }

    return service;
  }
}
