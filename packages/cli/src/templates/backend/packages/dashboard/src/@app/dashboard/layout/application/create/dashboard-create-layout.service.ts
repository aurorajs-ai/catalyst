/**
 * @aurora-catalyst-generated
 * @source blueprint/dashboard/layout.module.yaml
 */
import { DashboardCreateLayoutInput } from '@api/graphql.js';
import { DashboardDrizzleLayoutRepository } from '@app/dashboard/layout/infrastructure/drizzle/dashboard-drizzle-layout.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class DashboardCreateLayoutService {
  constructor(private readonly repository: DashboardDrizzleLayoutRepository) {}

  async main(payload: DashboardCreateLayoutInput, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
