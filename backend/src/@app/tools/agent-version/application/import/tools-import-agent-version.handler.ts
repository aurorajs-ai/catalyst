/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-version.module.yaml
 */
import {
  ToolsAgentVersion,
  ToolsAgentVersionStatusEnum,
  ToolsImportAgentVersionInput,
} from '@api/graphql.js';
import { ToolsImportAgentVersionDto } from '@api/tools/agent-version/index.js';
import { ToolsDrizzleAgentMajorRepository } from '@app/tools/agent-major/infrastructure/drizzle/tools-drizzle-agent-major.repository.js';
import { ToolsAgentVersionFieldSchema } from '@app/tools/agent-version/domain/index.js';
import { ToolsDrizzleAgentVersionRepository } from '@app/tools/agent-version/infrastructure/drizzle/tools-drizzle-agent-version.repository.js';
import {
  TOOLS_AGENT_PROVIDERS,
  toolsAgentImportInvalidFile,
  toolsAgentImportShapeMismatch,
  toolsAgentImportUnknownAgent,
  toolsAgentImportUnknownMajor,
  toolsAgentVersionExists,
  type ToolsAgentProvider,
} from '@app/tools/agent/domain/index.js';
import { ToolsDrizzleAgentRepository } from '@app/tools/agent/infrastructure/drizzle/tools-drizzle-agent.repository.js';
import {
  toolsAssertAgentContent,
  toolsParseAgentVersionFile,
  type ToolsAgentVersionFile,
} from '@app/tools/agent/shared/functions/index.js';
import { ToolsAgentVersionLockService } from '@app/tools/agent/shared/services/index.js';
import { Format, HandlerMeta } from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class ToolsImportAgentVersionHandler {
  constructor(
    private readonly repository: ToolsDrizzleAgentVersionRepository,
    private readonly majorRepository: ToolsDrizzleAgentMajorRepository,
    private readonly agentRepository: ToolsDrizzleAgentRepository,
    private readonly lock: ToolsAgentVersionLockService,
    @Inject(TOOLS_AGENT_PROVIDERS) private readonly providers: ToolsAgentProvider[],
  ) {}

  /**
   * Always creates a draft, with the version number of the file.
   *
   * @rule BR-TOOLS-AGENT-005
   */
  @Format(ToolsAgentVersionFieldSchema)
  async main(
    payload: ToolsImportAgentVersionInput | ToolsImportAgentVersionDto,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAgentVersion> {
    const file = this.parse(payload.content);
    const { code, boundedContext, minor, content } = file;
    const name = `${boundedContext}/${code}`;

    const agent = await this.agentRepository.find({
      queryStatement: { where: { code: { eq: code }, boundedContext: { eq: boundedContext } } },
      handlerMeta,
    });
    if (!agent) throw toolsAgentImportUnknownAgent(name);

    const major = await this.majorRepository.find({
      queryStatement: { where: { agentId: { eq: agent.id }, number: { eq: file.major } } },
      handlerMeta,
    });
    if (!major) throw toolsAgentImportUnknownMajor(name, String(file.major));
    if (major.shapeHash !== file.shapeHash) {
      throw toolsAgentImportShapeMismatch(file.shapeHash, major.shapeHash);
    }
    toolsAssertAgentContent(content, major, this.providers);

    return this.lock.run(major.id, async (transaction) => {
      const meta: HandlerMeta = { ...handlerMeta, repositoryOptions: { transaction } };
      const existing = await this.repository.find({
        queryStatement: { where: { majorId: { eq: major.id }, minor: { eq: minor } } },
        handlerMeta: meta,
      });
      if (existing) throw toolsAgentVersionExists(`${file.major}.${minor}`);

      await this.repository.create(
        {
          id: payload.id,
          majorId: major.id,
          minor,
          status: ToolsAgentVersionStatusEnum.DRAFT,
          ...content,
        },
        { createOptions: { transaction } },
      );

      return this.repository.findById(payload.id, { handlerMeta: meta });
    });
  }

  private parse(source: string): ToolsAgentVersionFile {
    try {
      return toolsParseAgentVersionFile(source);
    } catch (error) {
      throw toolsAgentImportInvalidFile((error as Error).message);
    }
  }
}
