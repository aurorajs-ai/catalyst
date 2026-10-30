import type { RepositoryOptions } from '@aurorajs.dev/core-back';
import type { AutomationRulesEngineStateBindingDeclaration } from '@bridges/automation/rules-engine/index.js';
import {
  AUTOMATION_STATE_MACHINE_READER,
  AUTOMATION_STATE_MACHINE_TRANSITIONER,
  type IAutomationStateMachineReader,
  type IAutomationStateMachineTransitioner,
} from '@bridges/automation/state-machine/index.js';
import { Inject, Injectable } from '@nestjs/common';

export interface AutomationRulesEngineMoveToStateInput<TItem extends { id: string }> {
  entityType: string;
  item: TItem;
  /** The action row's parameters: `{ stateCode }`. */
  parameters: Record<string, unknown>;
  /** Options of the action's savepoint: history and the consumer's `stateId` share it. */
  options: RepositoryOptions;
  stateBinding: AutomationRulesEngineStateBindingDeclaration<TItem>;
  /** The run's current state id: read from the item once, advanced after each successful move. */
  runState: { stateId: string };
}

/**
 * The built-in `MOVE_TO_STATE` action (design D9): moves the item through its state machine as the
 * system (automatic transition, no account) and has the consumer write its own `stateId`. It knows
 * the machine through its ports and never the consumer.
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
    const { entityType, item, options, stateBinding, runState } = input;
    const { stateCode } = input.parameters;

    if (typeof stateCode !== 'string' || stateCode === '') {
      throw new Error('MOVE_TO_STATE requires the parameter "stateCode" as a non-empty string');
    }

    const target = await this.reader.findStateByCode(entityType, stateCode);

    if (!target) {
      throw new Error(`State "${stateCode}" does not exist for entity "${entityType}"`);
    }

    if (target.id === runState.stateId) {
      return { isUnchanged: true };
    }

    const fromStateId = runState.stateId;

    await this.transitioner.transition(
      entityType,
      item.id,
      fromStateId,
      target.id,
      true,
      null,
      options,
    );
    await stateBinding.writeStateId(item.id, target.id, options);

    runState.stateId = target.id;

    return { fromStateId, toStateId: target.id, toStateCode: target.code };
  }
}
