/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition.module.yaml
 */
import { AutomationRulesEngineDefinition } from '@api/graphql.js';
import { AutomationFindRulesEngineDefinitionByIdService } from '@app/automation/rules-engine-definition/application/find/automation-find-rules-engine-definition-by-id.service.js';
import { AutomationRulesEngineDefinitionFieldSchema } from '@app/automation/rules-engine-definition/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AutomationFindRulesEngineDefinitionByIdHandler {
  constructor(private readonly findByIdService: AutomationFindRulesEngineDefinitionByIdService) {}

  @Format(AutomationRulesEngineDefinitionFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDefinition> {
    const rulesEngineDefinition = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!rulesEngineDefinition) {
      throw new NotFoundException(`AutomationRulesEngineDefinition with id: ${id}, not found`);
    }

    return rulesEngineDefinition;
  }
}
