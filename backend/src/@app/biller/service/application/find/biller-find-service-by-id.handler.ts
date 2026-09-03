/**
 * @aurora-catalyst-generated
 * @source cliter/biller/service.aurora.yaml
 */
import { BillerService } from '@api/graphql';
import { BillerFindServiceByIdService } from '@app/biller/service/application/find/biller-find-service-by-id.service';
import { BillerServiceFieldSchema } from '@app/biller/service/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BillerFindServiceByIdHandler {
  constructor(private readonly findByIdService: BillerFindServiceByIdService) {}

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

    return service;
  }
}
