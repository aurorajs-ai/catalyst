/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code.aurora.yaml
 */
import { AutomationUpdateRulesEngineDestinationCodesInput } from '@api/graphql.js';
import { AutomationDrizzleRulesEngineDestinationCodeRepository } from '@app/automation/rules-engine-destination-code/infrastructure/drizzle/automation-drizzle-rules-engine-destination-code.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationUpdateRulesEngineDestinationCodesService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineDestinationCodeRepository) {}

  async main(
    payload: AutomationUpdateRulesEngineDestinationCodesInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.update(payload, {
      queryStatement,
      constraint,
      handlerMeta,
      updateOptions: handlerMeta?.repositoryOptions,
    });
  }
}
