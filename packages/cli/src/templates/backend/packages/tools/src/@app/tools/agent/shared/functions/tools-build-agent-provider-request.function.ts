import { ToolsAgentMajor, ToolsAgentVersion } from '@api/graphql.js';
import type {
  ToolsAgentProvider,
  ToolsAgentProviderRequest,
} from '@app/tools/agent/domain/index.js';
import {
  ToolsAgentRunError,
  type ToolsAgentDocument,
  type ToolsAgentMessage,
} from '@bridges/tools/agent/index.js';
import { toolsBuildAgentOutputSchema } from './tools-build-agent-output-schema.function.js';
import { toolsCheckAgentInput } from './tools-check-agent-input.function.js';
import type { ToolsAgentInputFields } from './tools-check-agent-template.function.js';
import { toolsCompileAgentTemplate } from './tools-render-agent-template.function.js';
import { toolsStripAgentNotStored } from './tools-strip-agent-not-stored.function.js';

export type ToolsAgentCapability = 'streaming' | 'deferred';

/**
 * The one call a version makes for an input, the same for a run and for a battery. It refuses what
 * the input or the adapter of the version does not allow, before any provider is called.
 */
export function toolsBuildAgentProviderRequest({
  major,
  version,
  input,
  providers,
  capability,
}: {
  major: ToolsAgentMajor;
  version: ToolsAgentVersion;
  input: unknown;
  providers: ToolsAgentProvider[];
  capability?: ToolsAgentCapability;
}): {
  provider: ToolsAgentProvider;
  request: ToolsAgentProviderRequest;
  /** The input as a run stores it. */
  record: unknown;
} {
  const fields = major.inputDefinition as ToolsAgentInputFields;
  toolsCheckAgentInput(input, fields);

  const values = input as Record<string, unknown>;
  const record = { ...values };
  const documents: ToolsAgentDocument[] = [];
  const history: ToolsAgentMessage[] = [];
  for (const [name, field] of Object.entries(fields)) {
    if (!values[name]) continue;
    if (field.type === 'conversation') history.push(...(values[name] as ToolsAgentMessage[]));
    if (field.type === 'document') {
      const document = values[name] as ToolsAgentDocument;
      documents.push(document);
      record[name] = { mediaType: document.mediaType, reference: document.reference ?? null };
    }
  }

  const provider = providers.find((candidate) => candidate.name === version.provider);
  if (!provider) {
    throw new ToolsAgentRunError(
      'PROVIDER_UNAVAILABLE',
      `The provider "${version.provider}" has no adapter in this installation`,
    );
  }
  assertCapabilities(provider, version.effort, documents.length > 0, capability);

  return {
    provider,
    record: toolsStripAgentNotStored(record, (major.notStored as { input: string[] }).input),
    request: {
      model: version.model,
      effort: version.effort,
      maxTokens: version.maxTokens,
      system: version.systemPrompt,
      history,
      documents: documents.map(({ mediaType, content }) => ({ mediaType, content })),
      text: toolsCompileAgentTemplate(version.messageTemplate)(values),
      outputSchema: toolsBuildAgentOutputSchema(
        major.outputSchema,
        version.descriptions as Record<string, string>,
      ),
    },
  };
}

function assertCapabilities(
  { name, capabilities }: ToolsAgentProvider,
  effort: string,
  hasDocuments: boolean,
  capability?: ToolsAgentCapability,
): void {
  const missing = [
    hasDocuments && !capabilities.documents && 'documents',
    capability && !capabilities[capability] && capability,
    !capabilities.effortLevels.includes(effort) && `effort "${effort}"`,
  ].filter(Boolean);

  if (missing.length > 0) {
    throw new ToolsAgentRunError(
      'UNSUPPORTED',
      `The provider "${name}" does not support ${missing.join(', ')}`,
    );
  }
}
