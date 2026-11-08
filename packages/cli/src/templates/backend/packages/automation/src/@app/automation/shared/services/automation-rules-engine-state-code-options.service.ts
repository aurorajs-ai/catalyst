// Leaf imports, not the module barrels: handlers of this BC import the `shared` barrel that exports
// this service, so a barrel back into a generated module closes a cycle the moment one of that
// module's handlers imports `shared`, and Nest's injection then breaks at boot.
import { AutomationFindStateMachineMachineService } from '@app/automation/state-machine-machine/application/find/automation-find-state-machine-machine.service.js';
import { AutomationGetStateMachineStatesService } from '@app/automation/state-machine-state/application/get/automation-get-state-machine-states.service.js';
import {
  CoreGetFallbackLangService,
  CoreI18nEmbeddedService,
  QueryStatement,
} from '@aurorajs.dev/core-back';
import type {
  AutomationRulesEngineOption,
  AutomationRulesEngineOptionsQuery,
} from '@bridges/automation/rules-engine/index.js';
import { Injectable } from '@nestjs/common';
import {
  joinAutomationRulesEngineStateCode,
  splitAutomationRulesEngineStateCode,
} from '../functions/automation-rules-engine-state-code.function.js';

/** Postgres `LIKE` reads `\`, `%` and `_` as pattern syntax; a person's search text is plain text. */
const escapeLike = (text: string): string => text.replace(/[\\%_]/g, '\\$&');

/**
 * Options resolver of the built-in `MOVE_TO_STATE` parameter `stateCode`: the states of the state
 * machines bound to an entity type, one per `field`, as `{ code, label }`. The code is
 * `<field>:<state code>` (the value the parameter stores) and the label is `<machine label>:
 * <state name>`, the name in the fallback language of the system (the options are not tied to a
 * request language). The engine owns this resolver because it also owns the action; a consumer
 * never declares it.
 *
 * @rule BR-AUTOMATION-RULES-ENGINE-031
 */
@Injectable()
export class AutomationRulesEngineStateCodeOptionsService {
  constructor(
    private readonly findMachineService: AutomationFindStateMachineMachineService,
    private readonly getStatesService: AutomationGetStateMachineStatesService,
    private readonly i18nService: CoreI18nEmbeddedService,
    private readonly getFallbackLangService: CoreGetFallbackLangService,
  ) {}

  async main(
    entityType: string,
    fields: string[],
    query: AutomationRulesEngineOptionsQuery,
  ): Promise<AutomationRulesEngineOption[]> {
    const { iso6392 } = await this.getFallbackLangService.get<{ iso6392: string }>();
    const options: AutomationRulesEngineOption[] = [];

    for (const field of fields) {
      const codes = query.codes && this.codesOfField(query.codes, field);

      if (codes && codes.length === 0) {
        continue;
      }

      const machine = await this.findMachineService.main({
        where: { entityType: { eq: entityType }, field: { eq: field } },
      } satisfies QueryStatement);

      if (!machine) {
        continue;
      }

      const clauses: Record<string, unknown>[] = [{ machineId: { eq: machine.id } }];

      if (codes) {
        clauses.push({ code: { in: codes } });
      }

      if (query.search) {
        const pattern = `%${escapeLike(query.search)}%`;

        clauses.push({
          or: [{ code: { iLike: pattern } }, { nameI18nSearchText: { iLike: pattern } }],
        });
      }

      const states = await this.getStatesService.main({
        where: { and: clauses },
        order: [{ field: 'sort', dir: 'asc' }],
        limit: query.limit,
      } as QueryStatement);

      for (const state of states) {
        const name =
          this.i18nService.resolveLabel(state.nameI18n, iso6392, state.translatedLocales) ||
          state.code;

        options.push({
          code: joinAutomationRulesEngineStateCode(field, state.code),
          label: `${machine.label}: ${name}`,
        });
      }
    }

    return options.slice(0, query.limit);
  }

  /** The state codes requested for `field`: a requested value is `field:code`, split on the first colon. */
  private codesOfField(requested: string[], field: string): string[] {
    return requested.flatMap((value) => {
      const parsed = splitAutomationRulesEngineStateCode(value);

      return parsed?.field === field ? [parsed.code] : [];
    });
  }
}
