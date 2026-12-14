/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-decision.module.yaml
 */
import { AutomationRulesEngineDecision } from '@api/graphql.js';
import { AutomationDrizzleRulesEngineDecisionRepository } from '@app/automation/rules-engine-decision/infrastructure/drizzle/automation-drizzle-rules-engine-decision.repository.js';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationPaginateRulesEngineDecisionsService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineDecisionRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination<AutomationRulesEngineDecision>> {
    const pagination = await this.repository.paginate({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return pagination;
  }
}
