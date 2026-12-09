/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-operator.module.yaml
 */
import { AutomationRulesEngineOperator } from '@api/graphql.js';
import { AutomationGetRulesEngineOperatorsService } from '@app/automation/rules-engine-operator/application/get/automation-get-rules-engine-operators.service.js';
import { AutomationRulesEngineOperatorFieldSchema } from '@app/automation/rules-engine-operator/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationGetRulesEngineOperatorsHandler {
  constructor(private readonly getService: AutomationGetRulesEngineOperatorsService) {}

  @Format(AutomationRulesEngineOperatorFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineOperator[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
