/**
 * @aurora-catalyst-generated
 * @source blueprint/dashboard/layout.module.yaml
 */
import { DashboardLayout } from '@api/graphql.js';
import { DashboardDrizzleLayoutRepository } from '@app/dashboard/layout/infrastructure/drizzle/dashboard-drizzle-layout.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class DashboardFindLayoutService {
  constructor(private readonly repository: DashboardDrizzleLayoutRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<DashboardLayout> {
    const layout = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return layout;
  }
}
