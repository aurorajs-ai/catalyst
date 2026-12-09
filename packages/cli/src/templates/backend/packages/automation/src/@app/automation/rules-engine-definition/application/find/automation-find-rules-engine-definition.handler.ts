/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition.module.yaml
 */
import { AutomationRulesEngineDefinition } from '@api/graphql.js';
import { AutomationFindRulesEngineDefinitionService } from '@app/automation/rules-engine-definition/application/find/automation-find-rules-engine-definition.service.js';
import { AutomationRulesEngineDefinitionFieldSchema } from '@app/automation/rules-engine-definition/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AutomationFindRulesEngineDefinitionHandler {
  constructor(private readonly findService: AutomationFindRulesEngineDefinitionService) {}

  @Format(AutomationRulesEngineDefinitionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDefinition> {
    const rulesEngineDefinition = await this.findService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    if (!rulesEngineDefinition) {
      throw new NotFoundException(`AutomationRulesEngineDefinition not found`);
    }

    return rulesEngineDefinition;
  }
}
