/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-operator.module.yaml
 */
import { AutomationRulesEngineOperator } from '@api/graphql.js';
import { AutomationDrizzleRulesEngineOperatorRepository } from '@app/automation/rules-engine-operator/infrastructure/drizzle/automation-drizzle-rules-engine-operator.repository.js';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationPaginateRulesEngineOperatorsService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineOperatorRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination<AutomationRulesEngineOperator>> {
    const pagination = await this.repository.paginate({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return pagination;
  }
}
