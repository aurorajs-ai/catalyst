// Leaf imports, not the module barrels: see the note in the write plan executor.
import { AutomationGetRulesEngineDefinitionsService } from '@app/automation/rules-engine-definition/application/get/automation-get-rules-engine-definitions.service.js';
import { AutomationUpdateRulesEngineDefinitionByIdService } from '@app/automation/rules-engine-definition/application/update/automation-update-rules-engine-definition-by-id.service.js';
import { AutomationGetRulesEngineRulesService } from '@app/automation/rules-engine-rule/application/get/automation-get-rules-engine-rules.service.js';
import { AutomationUpdateRulesEngineRuleByIdService } from '@app/automation/rules-engine-rule/application/update/automation-update-rules-engine-rule-by-id.service.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import {
  automationRulesEnginePriorities,
  automationRulesEnginePriorityDeltas,
} from '../functions/automation-rules-engine-priorities.function.js';

/**
 * Brings one entity to its canonical numbering (design D4), so gaps and ties never persist: the
 * definitions take the positions 0..n-1 in their current order and every generated rule takes the
 * two-level priority. Only what differs is written. The caller owns the transaction and passes its
 * handler meta; the save, both reorders and the definition delete end with this call.
 */
@Injectable()
export class AutomationRulesEngineRenumberService {
  constructor(
    private readonly getDefinitionsService: AutomationGetRulesEngineDefinitionsService,
    private readonly updateDefinitionByIdService: AutomationUpdateRulesEngineDefinitionByIdService,
    private readonly getRulesService: AutomationGetRulesEngineRulesService,
    private readonly updateRuleByIdService: AutomationUpdateRulesEngineRuleByIdService,
  ) {}

  async main(entityId: string, handlerMeta: HandlerMeta): Promise<void> {
    const definitions = await this.getDefinitionsService.main(
      { where: { entityId: { eq: entityId } }, relations: { rows: true } },
      {},
      handlerMeta,
    );
    const ordered = [...definitions].sort((first, second) => first.sort - second.sort);

    for (const [position, definition] of ordered.entries()) {
      if (definition.sort !== position) {
        await this.updateDefinitionByIdService.main(
          { id: definition.id, sort: position },
          undefined,
          handlerMeta,
        );
      }
    }

    const priorities = automationRulesEnginePriorities(
      entityId,
      ordered.map((definition, position) => ({
        entityId: definition.entityId,
        sort: position,
        rows: (definition.rows ?? []).map((row) => ({
          id: row!.id,
          sort: row!.sort,
          isActive: row!.isActive,
        })),
      })),
    );
    const rules = await this.getRulesService.main(
      { where: { entityId: { eq: entityId } } },
      {},
      handlerMeta,
    );

    for (const delta of automationRulesEnginePriorityDeltas(rules, priorities)) {
      await this.updateRuleByIdService.main(delta, undefined, handlerMeta);
    }
  }
}
