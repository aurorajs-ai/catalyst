/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-field.module.yaml
 */
import { AutomationRulesEngineField } from '@api/graphql.js';
import { AutomationFindRulesEngineFieldService } from '@app/automation/rules-engine-field/application/find/automation-find-rules-engine-field.service.js';
import { AutomationRulesEngineFieldFieldSchema } from '@app/automation/rules-engine-field/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AutomationFindRulesEngineFieldHandler {
  constructor(private readonly findService: AutomationFindRulesEngineFieldService) {}

  @Format(AutomationRulesEngineFieldFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineField> {
    const rulesEngineField = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!rulesEngineField) {
      throw new NotFoundException(`AutomationRulesEngineField not found`);
    }

    return rulesEngineField;
  }
}
