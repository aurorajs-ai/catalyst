/**
 * @aurora-catalyst-generated
 * @source cliter/dashboard/layout-item.aurora.yaml
 */
import { DashboardLayoutItem } from '@api/graphql';
import { DashboardSequelizeLayoutItemRepository } from '@app/dashboard/layout-item';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';

@Injectable()
export class DashboardGetLayoutItemsService {
  constructor(private readonly repository: DashboardSequelizeLayoutItemRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<DashboardLayoutItem[]> {
    return await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });
  }
}
