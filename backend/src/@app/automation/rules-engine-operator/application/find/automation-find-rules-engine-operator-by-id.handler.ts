/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-operator.module.yaml
 */
import { AutomationRulesEngineOperator } from '@api/graphql.js';
import { AutomationFindRulesEngineOperatorByIdService } from '@app/automation/rules-engine-operator/application/find/automation-find-rules-engine-operator-by-id.service.js';
import { AutomationRulesEngineOperatorFieldSchema } from '@app/automation/rules-engine-operator/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AutomationFindRulesEngineOperatorByIdHandler {
  constructor(private readonly findByIdService: AutomationFindRulesEngineOperatorByIdService) {}

  @Format(AutomationRulesEngineOperatorFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineOperator> {
    const rulesEngineOperator = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!rulesEngineOperator) {
      throw new NotFoundException(`AutomationRulesEngineOperator with id: ${id}, not found`);
    }

    return rulesEngineOperator;
  }
}
