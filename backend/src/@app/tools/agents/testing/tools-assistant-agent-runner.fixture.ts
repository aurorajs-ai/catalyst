/**
 * The real agent runner over memory instead of the database: version `1.0` of the assistant as the
 * loader would seed it, and the runs it writes kept in a list. The adapter spec and the contract
 * suite use it, so neither needs to boot the application.
 */
import type { ToolsAgentProvider } from '@app/tools/agent/domain/index.js';
import { ToolsAgentRegistryService } from '@app/tools/agent/shared/services/tools-agent-registry.service.js';
import { ToolsAgentRunnerService } from '@app/tools/agent/shared/services/tools-agent-runner.service.js';
import { TOOLS_ASSISTANT_AGENT } from '@app/tools/agents/assistant.agent.js';
import type { ToolsAgentDefinition } from '@bridges/tools/agent/index.js';

export function toolsAssistantAgentRunnerFixture({
  providers,
  content = {},
  monthlyTokenLimit = null,
  spentTokens = 0,
}: {
  providers: ToolsAgentProvider[];
  /** What the active version changes over the version `1.0` of the file. */
  content?: Partial<ToolsAgentDefinition<unknown, unknown>['content']>;
  monthlyTokenLimit?: number | null;
  spentTokens?: number;
}): { runner: ToolsAgentRunnerService; runs: Record<string, any>[] } {
  const { input, outputSchema, comparators, notStored } = TOOLS_ASSISTANT_AGENT;
  const runs: Record<string, any>[] = [];
  const runner = new ToolsAgentRunnerService(
    undefined as never,
    { find: async () => ({ id: 'agent-id', monthlyTokenLimit }) } as never,
    {
      find: async () => ({
        id: 'major-id',
        number: 1,
        inputDefinition: input,
        outputSchema,
        comparators,
        notStored,
      }),
    } as never,
    {
      find: async () => ({
        id: 'version-id',
        minor: 0,
        ...TOOLS_ASSISTANT_AGENT.content,
        ...content,
      }),
    } as never,
    { create: async (run: Record<string, any>) => void runs.push(run) } as never,
    { recordRun: async () => undefined } as never,
    { total: async () => spentTokens } as never,
    new ToolsAgentRegistryService(),
    providers,
  );

  return { runner, runs };
}
