/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/issue-type.module.yaml
 */
import { ProductionPlanningCreateIssueTypeInput } from '@api/graphql.js';
import { ProductionPlanningDrizzleIssueTypeRepository } from '@app/production-planning/issue-type/infrastructure/drizzle/production-planning-drizzle-issue-type.repository.js';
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
