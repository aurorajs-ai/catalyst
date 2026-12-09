/**
 * @aurora-catalyst-generated
 * @source blueprint/dashboard/layout-item.module.yaml
 */
import { DashboardCreateLayoutItemInput } from '@api/graphql.js';
import { DashboardDrizzleLayoutItemRepository } from '@app/dashboard/layout-item/infrastructure/drizzle/dashboard-drizzle-layout-item.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class DashboardCreateLayoutItemService {
  constructor(private readonly repository: DashboardDrizzleLayoutItemRepository) {}

  async main(payload: DashboardCreateLayoutItemInput, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
