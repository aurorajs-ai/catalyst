/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-field.module.yaml
 */
import { AutomationRulesEngineField } from '@api/graphql.js';
import { AutomationGetRulesEngineFieldsService } from '@app/automation/rules-engine-field/application/get/automation-get-rules-engine-fields.service.js';
import { AutomationRulesEngineFieldFieldSchema } from '@app/automation/rules-engine-field/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationGetRulesEngineFieldsHandler {
  constructor(private readonly getService: AutomationGetRulesEngineFieldsService) {}

  @Format(AutomationRulesEngineFieldFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineField[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
