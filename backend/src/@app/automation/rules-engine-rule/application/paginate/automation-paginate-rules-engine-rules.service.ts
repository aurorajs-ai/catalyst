/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-rule.module.yaml
 */
import { AutomationRulesEngineRule } from '@api/graphql.js';
import { AutomationDrizzleRulesEngineRuleRepository } from '@app/automation/rules-engine-rule/infrastructure/drizzle/automation-drizzle-rules-engine-rule.repository.js';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationPaginateRulesEngineRulesService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineRuleRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination<AutomationRulesEngineRule>> {
    const pagination = await this.repository.paginate({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return pagination;
  }
}
