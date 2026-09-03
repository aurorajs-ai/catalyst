/**
 * @aurora-catalyst-generated
 * @source cliter/biller/device.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { BillerPaginateDevicesService } from '@app/biller/device/application/paginate/biller-paginate-devices.service';
import { BillerDeviceFieldSchema } from '@app/biller/device/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerPaginateDevicesHandler {
  constructor(private readonly paginateService: BillerPaginateDevicesService) {}

  @Format(BillerDeviceFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
