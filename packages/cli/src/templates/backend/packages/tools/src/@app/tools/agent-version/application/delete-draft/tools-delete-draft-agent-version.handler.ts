/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-version.module.yaml
 */
import { ToolsAgentVersionStatusEnum } from '@api/graphql.js';
import { ToolsDrizzleAgentVersionRepository } from '@app/tools/agent-version/infrastructure/drizzle/tools-drizzle-agent-version.repository.js';
import {
  toolsAgentVersionNotDraft,
  toolsAgentVersionNotFound,
} from '@app/tools/agent/domain/index.js';
import { ToolsAgentVersionLockService } from '@app/tools/agent/shared/services/index.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsDeleteDraftAgentVersionHandler {
  constructor(
    private readonly repository: ToolsDrizzleAgentVersionRepository,
    private readonly lock: ToolsAgentVersionLockService,
  ) {}

  /**
   * A draft was never active: no operation returns a version to DRAFT. Its batteries go by the
   * cascade of the database, which also refuses a version that a run or an activation names.
   *
   * @rule BR-TOOLS-AGENT-003
   */
  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<boolean> {
    const found = await this.repository.findById(id, { constraint, handlerMeta });
    if (!found) throw toolsAgentVersionNotFound(id);

    await this.lock.run(found.majorId, async (transaction) => {
      const meta: HandlerMeta = { ...handlerMeta, repositoryOptions: { transaction } };
      const version = await this.repository.findById(id, { handlerMeta: meta });
      if (!version) throw toolsAgentVersionNotFound(id);
      if (version.status !== ToolsAgentVersionStatusEnum.DRAFT) throw toolsAgentVersionNotDraft();

      await this.repository.deleteById(id, {
        deleteOptions: { transaction },
        handlerMeta: meta,
      });
    });

    return true;
  }
}
