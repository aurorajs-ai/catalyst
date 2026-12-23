/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent.module.yaml
 */
import {
  ToolsCreateAgentInput,
  ToolsUpdateAgentByIdInput,
  ToolsUpdateAgentsInput,
} from '@api/graphql.js';

/**
 * Internal service payload types for ToolsAgent — the public
 * write input intersected with its readonly properties as optional members.
 * Only the generated write SERVICES type their payload with these; handlers,
 * resolvers and controllers keep the narrower public input (design.md D8).
 */
export type ToolsCreateAgentPayload = ToolsCreateAgentInput & {
  code?: string;
  boundedContext?: string;
};

export type ToolsUpdateAgentByIdPayload = ToolsUpdateAgentByIdInput & {
  code?: string;
  boundedContext?: string;
};

export type ToolsUpdateAgentsPayload = ToolsUpdateAgentsInput & {
  code?: string;
  boundedContext?: string;
};
