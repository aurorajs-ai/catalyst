/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-version.module.yaml
 */
import {
  ToolsAgentVersion,
  ToolsAgentVersionStatusEnum,
  ToolsCreateDraftAgentVersionInput,
} from '@api/graphql.js';
import { ToolsCreateDraftAgentVersionDto } from '@api/tools/agent-version/index.js';
import { ToolsAgentVersionFieldSchema } from '@app/tools/agent-version/domain/index.js';
import { ToolsDrizzleAgentVersionRepository } from '@app/tools/agent-version/infrastructure/drizzle/tools-drizzle-agent-version.repository.js';
import { toolsAgentVersionNotFound } from '@app/tools/agent/domain/index.js';
import { ToolsAgentVersionLockService } from '@app/tools/agent/shared/services/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsCreateDraftAgentVersionHandler {
  constructor(
    private readonly repository: ToolsDrizzleAgentVersionRepository,
    private readonly lock: ToolsAgentVersionLockService,
  ) {}

  @Format(ToolsAgentVersionFieldSchema)
  async main(
    payload: ToolsCreateDraftAgentVersionInput | ToolsCreateDraftAgentVersionDto,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAgentVersion> {
    const found = await this.repository.findById(payload.sourceVersionId, {
      constraint,
      handlerMeta,
    });
    if (!found) throw toolsAgentVersionNotFound(payload.sourceVersionId);

    return this.lock.run(found.majorId, async (transaction) => {
      const meta: HandlerMeta = { ...handlerMeta, repositoryOptions: { transaction } };
      const source = await this.repository.findById(found.id, { handlerMeta: meta });
      if (!source) throw toolsAgentVersionNotFound(found.id);

      const lastMinor = await this.repository.max('minor', {
        queryStatement: { where: { majorId: { eq: source.majorId } } },
        handlerMeta: meta,
      });
      const { majorId, provider, model, effort, maxTokens } = source;
      const { systemPrompt, messageTemplate, descriptions } = source;

      await this.repository.create(
        {
          id: payload.id,
          majorId,
          minor: Number(lastMinor) + 1,
          status: ToolsAgentVersionStatusEnum.DRAFT,
          provider,
          model,
          effort,
          maxTokens,
          systemPrompt,
          messageTemplate,
          descriptions,
        },
        { createOptions: { transaction } },
      );

      return this.repository.findById(payload.id, { handlerMeta: meta });
    });
  }
}
