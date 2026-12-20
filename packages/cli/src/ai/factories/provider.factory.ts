import type { AiProviderName } from '../domain/types.ts';
import type { AiGeneratorPort } from '../ports/generator.port.ts';
import type { AiSetupPorts } from '../services/ai-setup.service.ts';

import { ClaudeAdapter } from '../adapters/claude.adapter.ts';
import { CodexAdapter } from '../adapters/codex.adapter.ts';
import { CopilotAdapter } from '../adapters/copilot.adapter.ts';
import { GeminiAdapter } from '../adapters/gemini.adapter.ts';
import { InquirerPromptAdapter } from '../adapters/inquirer-prompt.adapter.ts';
import { OpenCodeAdapter } from '../adapters/opencode.adapter.ts';

export function createAiSetupPorts(): AiSetupPorts {
  const generators = new Map<AiProviderName, AiGeneratorPort>();

  generators.set('claude', new ClaudeAdapter());
  generators.set('codex', new CodexAdapter());
  generators.set('copilot', new CopilotAdapter());
  generators.set('gemini', new GeminiAdapter());
  generators.set('opencode', new OpenCodeAdapter());

  return {
    generators,
    prompt: new InquirerPromptAdapter(),
  };
}
