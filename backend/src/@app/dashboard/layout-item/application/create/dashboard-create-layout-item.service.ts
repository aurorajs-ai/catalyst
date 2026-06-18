/**
 * @aurora-catalyst-generated
 * @source cliter/dashboard/layout-item.aurora.yaml
 */
import { DashboardCreateLayoutItemInput } from '@api/graphql';
import { DashboardSequelizeLayoutItemRepository } from '@app/dashboard/layout-item';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class DashboardCreateLayoutItemService {
  constructor(private readonly repository: DashboardSequelizeLayoutItemRepository) {}

  async main(payload: DashboardCreateLayoutItemInput, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
