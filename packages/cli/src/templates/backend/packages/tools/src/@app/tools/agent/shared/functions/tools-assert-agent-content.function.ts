import {
  toolsAgentContentInvalid,
  type ToolsAgentProvider,
} from '@app/tools/agent/domain/index.js';
import { toolsAgentOutputPaths } from './tools-agent-output-paths.function.js';
import type { ToolsAgentVersionFileContent } from './tools-agent-version-file.function.js';
import {
  findToolsAgentTemplateProblems,
  type ToolsAgentInputFields,
} from './tools-check-agent-template.function.js';

const INT32_MAX = 2_147_483_647;

/** The column lengths of the texts that have one. */
const MAX_LENGTHS = { provider: 64, model: 128, effort: 16 } as const;

/**
 * Checks the content of a version against the shape of its major version. A provider without an
 * adapter is accepted here and refused at activation.
 */
export function toolsAssertAgentContent(
  content: ToolsAgentVersionFileContent,
  major: { inputDefinition: unknown; outputSchema: string },
  providers: ToolsAgentProvider[],
): void {
  assertLimits(content);

  const adapter = providers.find((provider) => provider.name === content.provider);
  if (adapter && !adapter.capabilities.effortLevels.includes(content.effort)) {
    throw toolsAgentContentInvalid(
      `the provider ${adapter.name} has no effort level "${content.effort}"`,
    );
  }

  const problems = findToolsAgentTemplateProblems(
    content.messageTemplate,
    major.inputDefinition as ToolsAgentInputFields,
  );
  if (problems.length > 0) throw toolsAgentContentInvalid(problems.join('; '));

  assertDescriptions(content.descriptions, major.outputSchema);
}

function assertLimits(content: ToolsAgentVersionFileContent): void {
  for (const key of ['provider', 'model', 'effort', 'systemPrompt', 'messageTemplate'] as const) {
    if (typeof content[key] !== 'string' || content[key].trim() === '') {
      throw toolsAgentContentInvalid(`${key} is empty`);
    }
  }
  for (const [key, length] of Object.entries(MAX_LENGTHS)) {
    if (content[key as keyof typeof MAX_LENGTHS].length > length) {
      throw toolsAgentContentInvalid(`${key} is longer than ${length} characters`);
    }
  }
  const { maxTokens } = content;
  if (!Number.isInteger(maxTokens) || maxTokens < 1 || maxTokens > INT32_MAX) {
    throw toolsAgentContentInvalid('maxTokens must be a positive integer');
  }
}

function assertDescriptions(descriptions: unknown, outputSchema: string): void {
  if (typeof descriptions !== 'object' || descriptions === null || Array.isArray(descriptions)) {
    throw toolsAgentContentInvalid('descriptions must be a map of texts by field path');
  }
  const paths = toolsAgentOutputPaths(outputSchema);
  for (const [path, description] of Object.entries(descriptions)) {
    if (!paths.has(path)) {
      throw toolsAgentContentInvalid(`descriptions names an unknown output field "${path}"`);
    }
    if (typeof description !== 'string') {
      throw toolsAgentContentInvalid(`descriptions.${path} must be a text`);
    }
  }
}
