/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-condition.module.yaml
 */
import { AutomationRulesEngineCondition } from '@api/graphql.js';
import { AutomationFindRulesEngineConditionByIdService } from '@app/automation/rules-engine-condition/application/find/automation-find-rules-engine-condition-by-id.service.js';
import { AutomationRulesEngineConditionFieldSchema } from '@app/automation/rules-engine-condition/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AutomationFindRulesEngineConditionByIdHandler {
  constructor(private readonly findByIdService: AutomationFindRulesEngineConditionByIdService) {}

  @Format(AutomationRulesEngineConditionFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineCondition> {
    const rulesEngineCondition = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!rulesEngineCondition) {
      throw new NotFoundException(`AutomationRulesEngineCondition with id: ${id}, not found`);
    }

    return rulesEngineCondition;
  }
}
