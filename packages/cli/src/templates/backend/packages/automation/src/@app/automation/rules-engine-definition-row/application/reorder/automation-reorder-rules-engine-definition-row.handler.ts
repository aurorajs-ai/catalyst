/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-row.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen: the whole body. The scaffold takes an update-by-id
 * payload; this operation takes the definition and the complete ordered list of its rows
 * (design D3/D4).
 */
import { AutomationReorderRulesEngineDefinitionRowInput } from '@api/graphql.js';
import { AutomationGetRulesEngineDefinitionRowsService } from '@app/automation/rules-engine-definition-row/application/get/automation-get-rules-engine-definition-rows.service.js';
import { AutomationUpdateRulesEngineDefinitionRowByIdService } from '@app/automation/rules-engine-definition-row/application/update/automation-update-rules-engine-definition-row-by-id.service.js';
import { AutomationFindRulesEngineDefinitionByIdService } from '@app/automation/rules-engine-definition/application/find/automation-find-rules-engine-definition-by-id.service.js';
import {
  AutomationRulesEngineRenumberService,
  automationRulesEngineAssertReorderList,
} from '@app/automation/shared/index.js';
import { DRIZZLE_CONNECTION, HandlerMeta, type DrizzleDatabaseLike } from '@aurorajs.dev/core-back';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AutomationReorderRulesEngineDefinitionRowHandler {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: DrizzleDatabaseLike,
    private readonly findDefinitionByIdService: AutomationFindRulesEngineDefinitionByIdService,
    private readonly getRowsService: AutomationGetRulesEngineDefinitionRowsService,
    private readonly updateRowByIdService: AutomationUpdateRulesEngineDefinitionRowByIdService,
    private readonly renumberService: AutomationRulesEngineRenumberService,
  ) {}

  // Not decorated with @ApplySchema: the payload is a list of ids, not an aggregate.
  async main(
    payload: AutomationReorderRulesEngineDefinitionRowInput,
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    await this.db.transaction(async (tx) => {
      const txHandlerMeta: HandlerMeta = {
        ...handlerMeta,
        repositoryOptions: { ...handlerMeta?.repositoryOptions, transaction: tx },
      };
      const definition = await this.findDefinitionByIdService.main(
        payload.definitionId,
        undefined,
        txHandlerMeta,
      );

      if (!definition) {
        throw new NotFoundException(
          `AutomationRulesEngineDefinition with id: ${payload.definitionId}, not found`,
        );
      }

      const rows = await this.getRowsService.main(
        { where: { definitionId: { eq: payload.definitionId } } },
        {},
        txHandlerMeta,
      );

      automationRulesEngineAssertReorderList(
        rows.map((row) => row.id),
        payload.rowIds,
        { scope: payload.definitionId },
      );

      for (const [position, id] of payload.rowIds.entries()) {
        if (rows.find((row) => row.id === id)!.sort !== position) {
          await this.updateRowByIdService.main({ id, sort: position }, undefined, txHandlerMeta);
        }
      }

      await this.renumberService.main(definition.entityId, txHandlerMeta);
    });

    return true;
  }
}
