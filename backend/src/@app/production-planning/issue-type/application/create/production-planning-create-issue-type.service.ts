/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/issue-type.aurora.yaml
 */
import { ProductionPlanningCreateIssueTypeInput } from '@api/graphql';
import { ProductionPlanningDrizzleIssueTypeRepository } from '@app/production-planning/issue-type/infrastructure/drizzle/production-planning-drizzle-issue-type.repository';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningCreateIssueTypeService {
  constructor(private readonly repository: ProductionPlanningDrizzleIssueTypeRepository) {}

  async main(
    payload: ProductionPlanningCreateIssueTypeInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
