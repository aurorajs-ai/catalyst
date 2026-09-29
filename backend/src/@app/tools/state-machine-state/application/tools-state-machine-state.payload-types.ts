/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-state.aurora.yaml
 */
import {
  ToolsCreateStateMachineStateInput,
  ToolsUpdateStateMachineStateByIdInput,
  ToolsUpdateStateMachineStatesInput,
} from '@api/graphql.js';

/**
 * Internal service payload types for ToolsStateMachineState — the public
 * write input intersected with its readonly properties as optional members.
 * Only the generated write SERVICES type their payload with these; handlers,
 * resolvers and controllers keep the narrower public input (design.md D8).
 */
export type ToolsCreateStateMachineStatePayload = ToolsCreateStateMachineStateInput & {
  isMinimum?: boolean;
};

export type ToolsUpdateStateMachineStateByIdPayload = ToolsUpdateStateMachineStateByIdInput & {
  isMinimum?: boolean;
};

export type ToolsUpdateStateMachineStatesPayload = ToolsUpdateStateMachineStatesInput & {
  isMinimum?: boolean;
};
