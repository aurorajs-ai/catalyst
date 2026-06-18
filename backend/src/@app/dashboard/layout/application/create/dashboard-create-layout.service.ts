/**
 * @aurora-catalyst-generated
 * @source cliter/dashboard/layout.aurora.yaml
 */
import { DashboardCreateLayoutInput } from '@api/graphql';
import { DashboardSequelizeLayoutRepository } from '@app/dashboard/layout';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class DashboardCreateLayoutService {
  constructor(private readonly repository: DashboardSequelizeLayoutRepository) {}

  async main(payload: DashboardCreateLayoutInput, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
