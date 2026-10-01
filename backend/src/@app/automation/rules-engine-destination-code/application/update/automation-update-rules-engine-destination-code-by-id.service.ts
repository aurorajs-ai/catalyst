/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code.aurora.yaml
 */
import { AutomationUpdateRulesEngineDestinationCodeByIdInput } from '@api/graphql.js';
import { AutomationDrizzleRulesEngineDestinationCodeRepository } from '@app/automation/rules-engine-destination-code/infrastructure/drizzle/automation-drizzle-rules-engine-destination-code.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationUpdateRulesEngineDestinationCodeByIdService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineDestinationCodeRepository) {}

  async main(
    payload: AutomationUpdateRulesEngineDestinationCodeByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
