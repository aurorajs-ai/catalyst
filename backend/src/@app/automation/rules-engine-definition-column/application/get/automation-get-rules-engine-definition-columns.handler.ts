/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-column.module.yaml
 */
import { AutomationRulesEngineDefinitionColumn } from '@api/graphql.js';
import { AutomationGetRulesEngineDefinitionColumnsService } from '@app/automation/rules-engine-definition-column/application/get/automation-get-rules-engine-definition-columns.service.js';
import { AutomationRulesEngineDefinitionColumnFieldSchema } from '@app/automation/rules-engine-definition-column/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationGetRulesEngineDefinitionColumnsHandler {
  constructor(private readonly getService: AutomationGetRulesEngineDefinitionColumnsService) {}

  @Format(AutomationRulesEngineDefinitionColumnFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDefinitionColumn[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
