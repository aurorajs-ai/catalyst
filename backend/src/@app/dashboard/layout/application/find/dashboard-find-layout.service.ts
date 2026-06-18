/**
 * @aurora-catalyst-generated
 * @source cliter/dashboard/layout.aurora.yaml
 */
import { DashboardLayout } from '@api/graphql';
import { DashboardSequelizeLayoutRepository } from '@app/dashboard/layout';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';

@Injectable()
export class DashboardFindLayoutService {
  constructor(private readonly repository: DashboardSequelizeLayoutRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<DashboardLayout> {
    return await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });
  }
}
