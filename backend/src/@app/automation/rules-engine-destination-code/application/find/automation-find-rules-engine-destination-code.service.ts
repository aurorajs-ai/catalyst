/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code.aurora.yaml
 */
import { AutomationRulesEngineDestinationCode } from '@api/graphql.js';
import { AutomationDrizzleRulesEngineDestinationCodeRepository } from '@app/automation/rules-engine-destination-code/infrastructure/drizzle/automation-drizzle-rules-engine-destination-code.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationFindRulesEngineDestinationCodeService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineDestinationCodeRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDestinationCode> {
    const rulesEngineDestinationCode = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return rulesEngineDestinationCode;
  }
}
