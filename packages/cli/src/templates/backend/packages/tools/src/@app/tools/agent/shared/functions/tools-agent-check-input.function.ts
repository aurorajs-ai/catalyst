import { ToolsAgentMajor, ToolsAgentVersion } from '@api/graphql.js';
import type { ToolsAgentProviderCheckInput } from '@app/tools/agent/domain/index.js';
import type { ToolsAgentInputFields } from './tools-check-agent-template.function.js';

/** What a provider is asked to admit: the version, and what every run of its major can send. */
export function toolsAgentCheckInput(
  { model, effort, maxTokens }: ToolsAgentVersion,
  { inputDefinition }: ToolsAgentMajor,
): ToolsAgentProviderCheckInput {
  const takesDocuments = Object.values(inputDefinition as ToolsAgentInputFields).some(
    ({ type }) => type === 'document',
  );

  return { model, effort, maxTokens, takesDocuments };
}
