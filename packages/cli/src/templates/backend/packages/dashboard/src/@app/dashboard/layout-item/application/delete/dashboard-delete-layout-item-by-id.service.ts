/**
 * @aurora-catalyst-generated
 * @source cliter/dashboard/layout-item.aurora.yaml
 */
import { DashboardDrizzleLayoutItemRepository } from '@app/dashboard/layout-item/infrastructure/drizzle/dashboard-drizzle-layout-item.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class DashboardDeleteLayoutItemByIdService {
  constructor(private readonly repository: DashboardDrizzleLayoutItemRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const layoutItem = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(layoutItem.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
