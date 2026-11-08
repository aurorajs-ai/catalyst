import type { RepositoryOptions } from '@aurorajs.dev/core-back';
import type { AutomationRulesEngineStateBindingDeclaration } from '@bridges/automation/rules-engine/index.js';
import {
  AUTOMATION_STATE_MACHINE_READER,
  AUTOMATION_STATE_MACHINE_TRANSITIONER,
  type IAutomationStateMachineReader,
  type IAutomationStateMachineTransitioner,
} from '@bridges/automation/state-machine/index.js';
import { Inject, Injectable } from '@nestjs/common';
import { splitAutomationRulesEngineStateCode } from '../functions/automation-rules-engine-state-code.function.js';

export interface AutomationRulesEngineMoveToStateInput<TItem extends { id: string }> {
  entityType: string;
  item: TItem;
  /** The action row's parameters: `{ stateCode }`, the value being `<field>:<state code>`. */
  parameters: Record<string, unknown>;
  /** Options of the action's savepoint: history and the consumer's `stateId` share it. */
  options: RepositoryOptions;
  /** One binding per state field the entity opted in with. */
  stateBindings: AutomationRulesEngineStateBindingDeclaration<TItem>[];
  /**
   * The run's current state id per field: read from the item once, advanced after each successful
   * move of that field.
   */
  runState: Record<string, string>;
}

/**
 * The built-in `MOVE_TO_STATE` action (design D9): moves the item through its state machine as the
 * system (automatic transition, no account) and has the consumer write its own state column. The
 * parameter `stateCode` is `<field>:<code>`: the field picks the binding and so the machine, and the
 * framework never infers it. It knows the machine through its ports and never the consumer.
 *
 * @rule BR-AUTOMATION-RULES-ENGINE-031
 */
@Injectable()
export class AutomationRulesEngineMoveToStateService {
  constructor(
    @Inject(AUTOMATION_STATE_MACHINE_READER)
    private readonly reader: IAutomationStateMachineReader,
    @Inject(AUTOMATION_STATE_MACHINE_TRANSITIONER)
    private readonly transitioner: IAutomationStateMachineTransitioner,
  ) {}

  async main<TItem extends { id: string }>(
    input: AutomationRulesEngineMoveToStateInput<TItem>,
  ): Promise<Record<string, unknown>> {
    const { entityType, item, options, stateBindings, runState } = input;
    const { stateCode } = input.parameters;

    if (typeof stateCode !== 'string' || stateCode === '') {
      throw new Error('MOVE_TO_STATE requires the parameter "stateCode" as a non-empty string');
    }

    const parsed = splitAutomationRulesEngineStateCode(stateCode);

    if (!parsed) {
      throw new Error(`MOVE_TO_STATE expects "stateCode" as "field:code", got "${stateCode}"`);
    }

    const { field, code } = parsed;
    const stateBinding = stateBindings.find((binding) => binding.field === field);

    if (!stateBinding) {
      throw new Error(`Entity "${entityType}" has no state machine bound to field "${field}"`);
    }

    const target = await this.reader.findStateByCode(entityType, field, code);

    if (!target) {
      throw new Error(
        `State "${code}" does not exist for entity "${entityType}" on field "${field}"`,
      );
    }

    if (target.id === runState[field]) {
      return { isUnchanged: true };
    }

    const fromStateId = runState[field];

    await this.transitioner.transition(
      entityType,
      field,
      item.id,
      fromStateId,
      target.id,
      true,
      null,
      options,
    );
    await stateBinding.writeStateId(item.id, target.id, options);

    runState[field] = target.id;

    return { fromStateId, toStateId: target.id, toStateCode: target.code };
  }
}
