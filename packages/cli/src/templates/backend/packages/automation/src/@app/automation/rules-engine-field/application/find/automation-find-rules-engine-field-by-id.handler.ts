/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-field.module.yaml
 */
import { AutomationRulesEngineField } from '@api/graphql.js';
import { AutomationFindRulesEngineFieldByIdService } from '@app/automation/rules-engine-field/application/find/automation-find-rules-engine-field-by-id.service.js';
import { AutomationRulesEngineFieldFieldSchema } from '@app/automation/rules-engine-field/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AutomationFindRulesEngineFieldByIdHandler {
  constructor(private readonly findByIdService: AutomationFindRulesEngineFieldByIdService) {}

  @Format(AutomationRulesEngineFieldFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineField> {
    const rulesEngineField = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!rulesEngineField) {
      throw new NotFoundException(`AutomationRulesEngineField with id: ${id}, not found`);
    }

    return rulesEngineField;
  }
}
