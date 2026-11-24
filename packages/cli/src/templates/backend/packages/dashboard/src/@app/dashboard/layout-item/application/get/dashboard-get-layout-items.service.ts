/**
 * @aurora-catalyst-generated
 * @source blueprint/dashboard/layout-item.module.yaml
 */
import { DashboardLayoutItem } from '@api/graphql.js';
import { DashboardDrizzleLayoutItemRepository } from '@app/dashboard/layout-item/infrastructure/drizzle/dashboard-drizzle-layout-item.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class DashboardGetLayoutItemsService {
  constructor(private readonly repository: DashboardDrizzleLayoutItemRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<DashboardLayoutItem[]> {
    const rows = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return rows;
  }
}
