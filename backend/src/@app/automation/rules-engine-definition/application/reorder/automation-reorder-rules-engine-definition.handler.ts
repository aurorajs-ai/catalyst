/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen: the whole body. The scaffold takes an update-by-id
 * payload; this operation takes the entity and the complete ordered list of its definitions
 * (design D3/D4).
 */
import { AutomationReorderRulesEngineDefinitionInput } from '@api/graphql.js';
import { AutomationGetRulesEngineDefinitionsService } from '@app/automation/rules-engine-definition/application/get/automation-get-rules-engine-definitions.service.js';
import { AutomationUpdateRulesEngineDefinitionByIdService } from '@app/automation/rules-engine-definition/application/update/automation-update-rules-engine-definition-by-id.service.js';
import {
  AutomationRulesEngineRenumberService,
  automationRulesEngineAssertReorderList,
} from '@app/automation/shared/index.js';
import { DRIZZLE_CONNECTION, HandlerMeta, type DrizzleDatabaseLike } from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class AutomationReorderRulesEngineDefinitionHandler {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: DrizzleDatabaseLike,
    private readonly getDefinitionsService: AutomationGetRulesEngineDefinitionsService,
    private readonly updateDefinitionByIdService: AutomationUpdateRulesEngineDefinitionByIdService,
    private readonly renumberService: AutomationRulesEngineRenumberService,
  ) {}

  // Not decorated with @ApplySchema: the payload is a list of ids, not an aggregate.
  async main(
    payload: AutomationReorderRulesEngineDefinitionInput,
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    await this.db.transaction(async (tx) => {
      const txHandlerMeta: HandlerMeta = {
        ...handlerMeta,
        repositoryOptions: { ...handlerMeta?.repositoryOptions, transaction: tx },
      };
      const definitions = await this.getDefinitionsService.main(
        { where: { entityId: { eq: payload.entityId } } },
        {},
        txHandlerMeta,
      );

      automationRulesEngineAssertReorderList(
        definitions.map((definition) => definition.id),
        payload.definitionIds,
        { scope: payload.entityId },
      );

      for (const [position, id] of payload.definitionIds.entries()) {
        if (definitions.find((definition) => definition.id === id)!.sort !== position) {
          await this.updateDefinitionByIdService.main(
            { id, sort: position },
            undefined,
            txHandlerMeta,
          );
        }
      }

      await this.renumberService.main(payload.entityId, txHandlerMeta);
    });

    return true;
  }
}
