/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/issue-type.aurora.yaml
 */
import { ProductionPlanningUpdateIssueTypeByIdInput } from '@api/graphql.js';
import { ProductionPlanningDrizzleIssueTypeRepository } from '@app/production-planning/issue-type/infrastructure/drizzle/production-planning-drizzle-issue-type.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningUpdateIssueTypeByIdService {
  constructor(private readonly repository: ProductionPlanningDrizzleIssueTypeRepository) {}

  async main(
    payload: ProductionPlanningUpdateIssueTypeByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
