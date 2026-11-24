/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen: the whole body. The scaffold takes an update-by-id
 * payload and returns a boolean; this operation takes the whole definition (design D3), returns it
 * saved, and is the single write door of rules, conditions and actions (design D9).
 */
import {
  AutomationRulesEngineDefinition,
  AutomationSaveRulesEngineDefinitionInput,
} from '@api/graphql.js';
import { AutomationFindRulesEngineDefinitionService } from '@app/automation/rules-engine-definition/application/find/automation-find-rules-engine-definition.service.js';
import { AutomationGetRulesEngineDefinitionsService } from '@app/automation/rules-engine-definition/application/get/automation-get-rules-engine-definitions.service.js';
import { AutomationRulesEngineDefinitionFieldSchema } from '@app/automation/rules-engine-definition/domain/index.js';
import { AutomationGetRulesEngineRulesService } from '@app/automation/rules-engine-rule/application/get/automation-get-rules-engine-rules.service.js';
import {
  AutomationRulesEngineDefinitionCatalogService,
  AutomationRulesEngineRenumberService,
  AutomationRulesEngineWritePlanExecutorService,
  automationRulesEngineBuildWritePlan,
  automationRulesEngineDefinitionMissingPermissions,
  automationRulesEngineDefinitionPermissionParts,
  automationRulesEnginePriorities,
  automationRulesEngineToPersistedDefinition,
  automationRulesEngineToPersistedRules,
  automationRulesEngineValidateDefinition,
  automationStateMachineBadRequest,
  type AutomationRulesEnginePersistedRule,
} from '@app/automation/shared/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import {
  DRIZZLE_CONNECTION,
  Format,
  HandlerMeta,
  QueryStatement,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { ForbiddenException, Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';

/** The definition with everything the screen and the next save need. */
const DEFINITION_RELATIONS = {
  columns: true,
  rows: { relations: { cells: true } },
} satisfies QueryStatement['relations'];

@Injectable()
export class AutomationSaveRulesEngineDefinitionHandler {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: DrizzleDatabaseLike,
    private readonly findDefinitionService: AutomationFindRulesEngineDefinitionService,
    private readonly getDefinitionsService: AutomationGetRulesEngineDefinitionsService,
    private readonly getRulesService: AutomationGetRulesEngineRulesService,
    private readonly catalogService: AutomationRulesEngineDefinitionCatalogService,
    private readonly executor: AutomationRulesEngineWritePlanExecutorService,
    private readonly renumberService: AutomationRulesEngineRenumberService,
  ) {}

  // Not decorated with @ApplySchema: the payload is not aggregate-shaped (it nests columns, rows and
  // cells) and the pipeline would reject its `id`-keyed children as unknown properties.
  @Format(AutomationRulesEngineDefinitionFieldSchema)
  async main(
    payload: AutomationSaveRulesEngineDefinitionInput,
    handlerMeta?: HandlerMeta & { currentAccount?: AuthenticatedAccount },
  ): Promise<AutomationRulesEngineDefinition> {
    await this.db.transaction(async (tx) => {
      const txHandlerMeta: HandlerMeta = {
        ...handlerMeta,
        repositoryOptions: { ...handlerMeta?.repositoryOptions, transaction: tx },
      };

      const storedDefinition = await this.findDefinitionService.main(
        { where: { id: { eq: payload.id } }, relations: DEFINITION_RELATIONS },
        undefined,
        txHandlerMeta,
      );

      if (storedDefinition && storedDefinition.entityId !== payload.entityId) {
        throw automationStateMachineBadRequest(
          'rulesEngineDefinitionEntityChanged',
          `The definition ${payload.id} belongs to another entity and cannot be moved`,
          { definitionId: payload.id },
        );
      }

      const persisted = storedDefinition
        ? automationRulesEngineToPersistedDefinition(storedDefinition)
        : null;

      // Permission before validation, both before the first write (design D3 steps 2 and 3).
      const missing = automationRulesEngineDefinitionMissingPermissions(
        automationRulesEngineDefinitionPermissionParts(persisted, payload),
        handlerMeta?.currentAccount?.dPermissions?.all ?? [],
      );

      if (missing.length > 0) {
        throw new ForbiddenException({
          statusCode: 403,
          message: 'Forbidden resource, requires the following permissions ' + missing.join(', '),
          error: 'Forbidden',
        });
      }

      await automationRulesEngineValidateDefinition(
        payload,
        await this.catalogService.main(payload, persisted, txHandlerMeta),
      );

      const otherDefinitions = await this.getDefinitionsService.main(
        {
          where: { and: [{ entityId: { eq: payload.entityId } }, { id: { ne: payload.id } }] },
          relations: { rows: true },
        },
        {},
        txHandlerMeta,
      );
      const persistedRules = persisted ? await this.readRules(payload.id, txHandlerMeta) : [];
      const sortOfNewDefinition = otherDefinitions.reduce(
        (highest, definition) => Math.max(highest, definition.sort + 1),
        0,
      );

      const priorities = automationRulesEnginePriorities(payload.entityId, [
        ...otherDefinitions.map((definition) => ({
          entityId: definition.entityId,
          sort: definition.sort,
          rows: (definition.rows ?? []).map((row) => ({
            id: row!.id,
            sort: row!.sort,
            isActive: row!.isActive,
          })),
        })),
        {
          entityId: payload.entityId,
          sort: persisted?.sort ?? sortOfNewDefinition,
          rows: payload.rows.map((row, position) => ({
            id: row.id,
            sort: position,
            isActive: row.isActive,
          })),
        },
      ]);

      await this.executor.main(
        automationRulesEngineBuildWritePlan({
          desired: payload,
          persisted,
          persistedRules,
          priorities,
          sortOfNewDefinition,
          newId: randomUUID,
        }),
        txHandlerMeta,
      );

      // The other definitions of the entity may shift: the new definition or the row count changed.
      await this.renumberService.main(payload.entityId, txHandlerMeta);
    });

    return await this.findDefinitionService.main(
      { where: { id: { eq: payload.id } }, relations: DEFINITION_RELATIONS },
      undefined,
      handlerMeta,
    );
  }

  private async readRules(
    definitionId: string,
    handlerMeta: HandlerMeta,
  ): Promise<AutomationRulesEnginePersistedRule[]> {
    const rules = await this.getRulesService.main(
      {
        where: { definitionId: { eq: definitionId } },
        relations: { conditions: true, actions: true },
      },
      {},
      handlerMeta,
    );

    return automationRulesEngineToPersistedRules(rules);
  }
}
