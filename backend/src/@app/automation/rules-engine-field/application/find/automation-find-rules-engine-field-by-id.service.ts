/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-field.module.yaml
 */
import { AutomationRulesEngineField } from '@api/graphql.js';
import { AutomationDrizzleRulesEngineFieldRepository } from '@app/automation/rules-engine-field/infrastructure/drizzle/automation-drizzle-rules-engine-field.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationFindRulesEngineFieldByIdService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineFieldRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineField> {
    const rulesEngineField = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return rulesEngineField;
  }
}
