// Leaf imports, not the module barrels: handlers of this BC import the `shared` barrel that exports
// this service, so a barrel back into a generated module closes a cycle the moment one of that
// module's handlers imports `shared`, and Nest's injection then breaks at boot.
import { AutomationFindStateMachineMachineService } from '@app/automation/state-machine-machine/application/find/automation-find-state-machine-machine.service.js';
import { AutomationGetStateMachineStatesService } from '@app/automation/state-machine-state/application/get/automation-get-state-machine-states.service.js';
import { QueryStatement } from '@aurorajs.dev/core-back';
import type {
  AutomationRulesEngineOption,
  AutomationRulesEngineOptionsQuery,
} from '@bridges/automation/rules-engine/index.js';
import { Injectable } from '@nestjs/common';

/** Postgres `LIKE` reads `\`, `%` and `_` as pattern syntax; a person's search text is plain text. */
const escapeLike = (text: string): string => text.replace(/[\\%_]/g, '\\$&');

/**
 * Options resolver of the built-in `MOVE_TO_STATE` parameter `stateCode`: the states of the state
 * machine of an entity type, as `{ code, label }` where the label is the state's name. The engine
 * owns this resolver because it also owns the action; a consumer never declares it.
 */
@Injectable()
export class AutomationRulesEngineStateCodeOptionsService {
  constructor(
    private readonly findMachineService: AutomationFindStateMachineMachineService,
    private readonly getStatesService: AutomationGetStateMachineStatesService,
  ) {}

  async main(
    entityType: string,
    query: AutomationRulesEngineOptionsQuery,
  ): Promise<AutomationRulesEngineOption[]> {
    const machine = await this.findMachineService.main({
      where: { entityType: { eq: entityType } },
    } satisfies QueryStatement);

    if (!machine) {
      return [];
    }

    const clauses: Record<string, unknown>[] = [{ machineId: { eq: machine.id } }];

    if (query.codes) {
      clauses.push({ code: { in: query.codes } });
    }

    if (query.search) {
      const pattern = `%${escapeLike(query.search)}%`;

      clauses.push({ or: [{ code: { iLike: pattern } }, { name: { iLike: pattern } }] });
    }

    const states = await this.getStatesService.main({
      where: { and: clauses },
      order: [{ field: 'sort', dir: 'asc' }],
      limit: query.limit,
    } as QueryStatement);

    return states.map((state) => ({ code: state.code, label: state.name }));
  }
}
