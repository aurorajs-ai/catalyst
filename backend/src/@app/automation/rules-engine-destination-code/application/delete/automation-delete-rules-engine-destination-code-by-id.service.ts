/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code.aurora.yaml
 */
import { AutomationDrizzleRulesEngineDestinationCodeRepository } from '@app/automation/rules-engine-destination-code/infrastructure/drizzle/automation-drizzle-rules-engine-destination-code.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationDeleteRulesEngineDestinationCodeByIdService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineDestinationCodeRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const rulesEngineDestinationCode = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(rulesEngineDestinationCode.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
