/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-state.module.yaml
 */
import {
  AutomationCreateStateMachineStateInput,
  AutomationUpdateStateMachineStateByIdInput,
  AutomationUpdateStateMachineStatesInput,
} from '@api/graphql.js';

/**
 * Internal service payload types for AutomationStateMachineState — the public
 * write input intersected with its readonly properties as optional members.
 * Only the generated write SERVICES type their payload with these; handlers,
 * resolvers and controllers keep the narrower public input (design.md D8).
 */
export type AutomationCreateStateMachineStatePayload = AutomationCreateStateMachineStateInput & {
  isMinimum?: boolean;
};

export type AutomationUpdateStateMachineStateByIdPayload =
  AutomationUpdateStateMachineStateByIdInput & {
    isMinimum?: boolean;
  };

export type AutomationUpdateStateMachineStatesPayload = AutomationUpdateStateMachineStatesInput & {
  isMinimum?: boolean;
};
