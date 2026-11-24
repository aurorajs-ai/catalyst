/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition.module.yaml
 */
import { AutomationRulesEngineDefinition } from '@api/graphql.js';
import { AutomationDeleteRulesEngineDefinitionByIdService } from '@app/automation/rules-engine-definition/application/delete/automation-delete-rules-engine-definition-by-id.service.js';
import { AutomationFindRulesEngineDefinitionByIdService } from '@app/automation/rules-engine-definition/application/find/automation-find-rules-engine-definition-by-id.service.js';
import { AutomationFindRulesEngineDefinitionService } from '@app/automation/rules-engine-definition/application/find/automation-find-rules-engine-definition.service.js';
import { AutomationRulesEngineDefinitionFieldSchema } from '@app/automation/rules-engine-definition/domain/index.js';
import { AutomationGetRulesEngineRulesService } from '@app/automation/rules-engine-rule/application/get/automation-get-rules-engine-rules.service.js';
import {
  AutomationRulesEngineRenumberService,
  AutomationRulesEngineWritePlanExecutorService,
  automationRulesEngineBuildWritePlan,
  automationRulesEngineToPersistedDefinition,
  automationRulesEngineToPersistedRules,
} from '@app/automation/shared/index.js';
import {
  DRIZZLE_CONNECTION,
  EmitEvent,
  Format,
  HandlerMeta,
  QueryStatement,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationDeleteRulesEngineDefinitionByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: AutomationDeleteRulesEngineDefinitionByIdService,
    private readonly findByIdService: AutomationFindRulesEngineDefinitionByIdService,
    /* #region AI customizations */
    // Direct service imports, not the module barrels: see the note in the write plan executor.
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: DrizzleDatabaseLike,
    private readonly findDefinitionService: AutomationFindRulesEngineDefinitionService,
    private readonly getRulesService: AutomationGetRulesEngineRulesService,
    private readonly executor: AutomationRulesEngineWritePlanExecutorService,
    private readonly renumberService: AutomationRulesEngineRenumberService,
    /* #endregion AI customizations */
  ) {}

  @EmitEvent('automation.rulesEngineDefinition.deleted')
  @Format(AutomationRulesEngineDefinitionFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDefinition> {
    const rulesEngineDefinition = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!rulesEngineDefinition) {
      throw new NotFoundException(`AutomationRulesEngineDefinition with id: ${id}, not found`);
    }

    /* #region AI customizations */
    // The YAML has no cascade option and the children's foreign keys would reject the generated
    // delete. Deleting a definition is saving it with no columns and no rows (the plan then removes
    // its rules, conditions, actions, cells, rows and columns), followed by the definition itself
    // and the renumbering of the entity, all in one transaction.
    await this.db.transaction(async (tx) => {
      const txHandlerMeta: HandlerMeta = {
        ...handlerMeta,
        repositoryOptions: { ...handlerMeta?.repositoryOptions, transaction: tx },
      };
      const stored = await this.findDefinitionService.main(
        {
          where: { id: { eq: id } },
          relations: { columns: true, rows: { relations: { cells: true } } },
        },
        undefined,
        txHandlerMeta,
      );
      const rules = await this.getRulesService.main(
        { where: { definitionId: { eq: id } }, relations: { conditions: true, actions: true } },
        {},
        txHandlerMeta,
      );

      await this.executor.main(
        automationRulesEngineBuildWritePlan({
          desired: {
            id,
            entityId: stored.entityId,
            name: stored.name,
            columns: [],
            rows: [],
          },
          persisted: automationRulesEngineToPersistedDefinition(stored),
          persistedRules: automationRulesEngineToPersistedRules(rules),
          priorities: new Map(),
          sortOfNewDefinition: 0,
          newId: () => {
            throw new Error('A delete plan creates nothing');
          },
        }),
        txHandlerMeta,
      );

      await this.deleteByIdService.main(id, constraint, txHandlerMeta);
      await this.renumberService.main(stored.entityId, txHandlerMeta);
    });
    /* #endregion AI customizations */

    return rulesEngineDefinition;
  }
}
