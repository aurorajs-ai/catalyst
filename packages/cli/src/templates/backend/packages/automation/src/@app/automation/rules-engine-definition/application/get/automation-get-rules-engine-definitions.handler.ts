/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition.module.yaml
 */
import { AutomationRulesEngineDefinition } from '@api/graphql.js';
import { AutomationGetRulesEngineDefinitionsService } from '@app/automation/rules-engine-definition/application/get/automation-get-rules-engine-definitions.service.js';
import { AutomationRulesEngineDefinitionFieldSchema } from '@app/automation/rules-engine-definition/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationGetRulesEngineDefinitionsHandler {
  constructor(private readonly getService: AutomationGetRulesEngineDefinitionsService) {}

  @Format(AutomationRulesEngineDefinitionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDefinition[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
