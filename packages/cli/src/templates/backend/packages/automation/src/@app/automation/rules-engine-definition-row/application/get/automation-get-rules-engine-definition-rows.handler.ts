/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-row.module.yaml
 */
import { AutomationRulesEngineDefinitionRow } from '@api/graphql.js';
import { AutomationGetRulesEngineDefinitionRowsService } from '@app/automation/rules-engine-definition-row/application/get/automation-get-rules-engine-definition-rows.service.js';
import { AutomationRulesEngineDefinitionRowFieldSchema } from '@app/automation/rules-engine-definition-row/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationGetRulesEngineDefinitionRowsHandler {
  constructor(private readonly getService: AutomationGetRulesEngineDefinitionRowsService) {}

  @Format(AutomationRulesEngineDefinitionRowFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDefinitionRow[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
