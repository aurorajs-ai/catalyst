/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-operator.module.yaml
 */
import { AutomationRulesEngineOperator } from '@api/graphql.js';
import { AutomationFindRulesEngineOperatorService } from '@app/automation/rules-engine-operator/application/find/automation-find-rules-engine-operator.service.js';
import { AutomationRulesEngineOperatorFieldSchema } from '@app/automation/rules-engine-operator/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AutomationFindRulesEngineOperatorHandler {
  constructor(private readonly findService: AutomationFindRulesEngineOperatorService) {}

  @Format(AutomationRulesEngineOperatorFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineOperator> {
    const rulesEngineOperator = await this.findService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    if (!rulesEngineOperator) {
      throw new NotFoundException(`AutomationRulesEngineOperator not found`);
    }

    return rulesEngineOperator;
  }
}
