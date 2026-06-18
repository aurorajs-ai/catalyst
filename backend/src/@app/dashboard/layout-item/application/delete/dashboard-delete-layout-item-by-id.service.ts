/**
 * @aurora-catalyst-generated
 * @source cliter/dashboard/layout-item.aurora.yaml
 */
import { DashboardSequelizeLayoutItemRepository } from '@app/dashboard/layout-item';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';

@Injectable()
export class DashboardDeleteLayoutItemByIdService {
  constructor(private readonly repository: DashboardSequelizeLayoutItemRepository) {}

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
