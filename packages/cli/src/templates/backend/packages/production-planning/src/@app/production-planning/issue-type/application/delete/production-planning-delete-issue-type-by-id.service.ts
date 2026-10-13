/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/issue-type.aurora.yaml
 */
import { ProductionPlanningDrizzleIssueTypeRepository } from '@app/production-planning/issue-type/infrastructure/drizzle/production-planning-drizzle-issue-type.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningDeleteIssueTypeByIdService {
  constructor(private readonly repository: ProductionPlanningDrizzleIssueTypeRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const issueType = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(issueType.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
