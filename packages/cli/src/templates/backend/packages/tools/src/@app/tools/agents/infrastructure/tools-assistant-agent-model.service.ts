// The files and not the barrels: the handlers of the agent modules import the barrel of these
// services, and the cycle leaves the classes declared after them undefined.
import { ToolsAgentRunnerService } from '@app/tools/agent/shared/services/tools-agent-runner.service.js';
import {
  TOOLS_ASSISTANT_AGENT,
  type ToolsAssistantAgentOutput,
} from '@app/tools/agents/assistant.agent.js';
import {
  ToolsAssistantModelError,
  ToolsAssistantModelLimitError,
  type ToolsAssistantModel,
  type ToolsAssistantModelInput,
  type ToolsAssistantModelOutput,
  type ToolsAssistantModelStreamEvent,
} from '@app/tools/assistant-usage/domain/index.js';
import { toolsAssistantExtractAnswerDeltas } from '@app/tools/assistant-usage/shared/index.js';
import { ToolsAgentRunError, type ToolsAgentRunResult } from '@bridges/tools/agent/index.js';
import { Injectable } from '@nestjs/common';
import { toolsToAssistantAgentInput } from '../shared/index.js';

/**
 * The model port of the assistant over the agent runner: the active version of the agent
 * `tools/assistant` chooses the provider, the model, the prompt and the message.
 */
@Injectable()
export class ToolsAssistantAgentModelService implements ToolsAssistantModel {
  constructor(private readonly runner: ToolsAgentRunnerService) {}

  async ask(input: ToolsAssistantModelInput): Promise<ToolsAssistantModelOutput> {
    try {
      return toOutput(
        await this.runner.run(TOOLS_ASSISTANT_AGENT, toolsToAssistantAgentInput(input)),
      );
    } catch (error) {
      throw toModelError(error);
    }
  }

  async *askStream(
    input: ToolsAssistantModelInput,
  ): AsyncGenerator<ToolsAssistantModelStreamEvent> {
    const extractAnswerDelta = toolsAssistantExtractAnswerDeltas();

    try {
      const events = this.runner.stream(TOOLS_ASSISTANT_AGENT, toolsToAssistantAgentInput(input));
      for await (const event of events) {
        if (event.type === 'complete') {
          yield { type: 'complete', output: toOutput(event.result) };
          continue;
        }

        const text = extractAnswerDelta(event.text);
        if (text.length > 0) yield { type: 'answer-delta', text };
      }
    } catch (error) {
      throw toModelError(error);
    }
  }
}

function toOutput({
  output,
  usage,
  model,
  version,
}: ToolsAgentRunResult<ToolsAssistantAgentOutput>): ToolsAssistantModelOutput {
  // The JSON schema the providers receive cannot ask for a text that is not empty.
  if (output.answer.length === 0) {
    throw new ToolsAssistantModelError('The answer of the assistant agent is empty.', usage);
  }

  return { ...output, usage, model, agentVersion: version.number };
}

// The message of a run error never holds a value of the input or of the answer.
function toModelError(error: unknown): unknown {
  if (!(error instanceof ToolsAgentRunError)) return error;

  return error.code === 'MONTHLY_LIMIT_REACHED'
    ? new ToolsAssistantModelLimitError(error.message)
    : new ToolsAssistantModelError(error.message, error.usage);
}
