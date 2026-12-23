/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-version.module.yaml
 */
import { ToolsAgentVersionFile } from '@api/graphql.js';
import { ToolsDrizzleAgentMajorRepository } from '@app/tools/agent-major/infrastructure/drizzle/tools-drizzle-agent-major.repository.js';
import { ToolsDrizzleAgentVersionRepository } from '@app/tools/agent-version/infrastructure/drizzle/tools-drizzle-agent-version.repository.js';
import { toolsAgentVersionNotFound } from '@app/tools/agent/domain/index.js';
import { ToolsDrizzleAgentRepository } from '@app/tools/agent/infrastructure/drizzle/tools-drizzle-agent.repository.js';
import { toolsSerializeAgentVersionFile } from '@app/tools/agent/shared/functions/index.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsExportAgentVersionHandler {
  constructor(
    private readonly repository: ToolsDrizzleAgentVersionRepository,
    private readonly majorRepository: ToolsDrizzleAgentMajorRepository,
    private readonly agentRepository: ToolsDrizzleAgentRepository,
  ) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAgentVersionFile> {
    const version = await this.repository.findById(id, { constraint, handlerMeta });
    if (!version) throw toolsAgentVersionNotFound(id);

    const major = await this.majorRepository.findById(version.majorId, { handlerMeta });
    const agent = await this.agentRepository.findById(major!.agentId, { handlerMeta });
    const { provider, model, effort, maxTokens, systemPrompt, messageTemplate } = version;

    return {
      fileName: `${agent!.code}-${major!.number}.${version.minor}.agent`,
      content: toolsSerializeAgentVersionFile({
        code: agent!.code,
        boundedContext: agent!.boundedContext,
        major: major!.number,
        minor: version.minor,
        shapeHash: major!.shapeHash,
        content: {
          provider,
          model,
          effort,
          maxTokens,
          systemPrompt,
          messageTemplate,
          descriptions: version.descriptions as Record<string, string>,
        },
      }),
    };
  }
}
