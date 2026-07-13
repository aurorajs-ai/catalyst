/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/issue-type.aurora.yaml
 */
import { ProductionPlanningUpdateIssueTypeByIdInput } from '@api/graphql';
import { ProductionPlanningDrizzleIssueTypeRepository } from '@app/production-planning/issue-type';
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
