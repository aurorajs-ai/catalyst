/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { HubPaginateAppsService } from '@app/hub/app';
import { HubAppFieldSchema } from '@app/hub/app/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class HubPaginateAppsHandler {
  constructor(private readonly paginateService: HubPaginateAppsService) {}

  @Format(HubAppFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
