/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-version.module.yaml
 */
import { ToolsAgentVersionStatusEnum, ToolsUpdateDraftAgentVersionInput } from '@api/graphql.js';
import { ToolsUpdateDraftAgentVersionDto } from '@api/tools/agent-version/index.js';
import { ToolsDrizzleAgentMajorRepository } from '@app/tools/agent-major/infrastructure/drizzle/tools-drizzle-agent-major.repository.js';
import { ToolsDrizzleAgentVersionRepository } from '@app/tools/agent-version/infrastructure/drizzle/tools-drizzle-agent-version.repository.js';
import {
  TOOLS_AGENT_PROVIDERS,
  toolsAgentVersionNotDraft,
  toolsAgentVersionNotFound,
  type ToolsAgentProvider,
} from '@app/tools/agent/domain/index.js';
import { toolsAssertAgentContent } from '@app/tools/agent/shared/functions/index.js';
import { ToolsAgentVersionLockService } from '@app/tools/agent/shared/services/index.js';
import { HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

/** What a person can change in a draft: its content, never the shape nor the lifecycle. */
const CONTENT_KEYS = [
  'provider',
  'model',
  'effort',
  'maxTokens',
  'systemPrompt',
  'messageTemplate',
  'descriptions',
] as const;

@Injectable()
export class ToolsUpdateDraftAgentVersionHandler {
  constructor(
    private readonly repository: ToolsDrizzleAgentVersionRepository,
    private readonly majorRepository: ToolsDrizzleAgentMajorRepository,
    private readonly lock: ToolsAgentVersionLockService,
    @Inject(TOOLS_AGENT_PROVIDERS) private readonly providers: ToolsAgentProvider[],
  ) {}

  /** @rule BR-TOOLS-AGENT-003 */
  async main(
    payload: ToolsUpdateDraftAgentVersionInput | ToolsUpdateDraftAgentVersionDto,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    const found = await this.repository.findById(payload.id, { constraint, handlerMeta });
    if (!found) throw toolsAgentVersionNotFound(payload.id);

    await this.lock.run(found.majorId, async (transaction) => {
      const meta: HandlerMeta = { ...handlerMeta, repositoryOptions: { transaction } };
      const version = await this.repository.findById(found.id, { handlerMeta: meta });
      if (!version) throw toolsAgentVersionNotFound(found.id);
      if (version.status !== ToolsAgentVersionStatusEnum.DRAFT) throw toolsAgentVersionNotDraft();

      const change = Object.fromEntries(
        CONTENT_KEYS.filter((key) => payload[key] !== undefined).map((key) => [key, payload[key]]),
      );
      const major = await this.majorRepository.findById(version.majorId, { handlerMeta: meta });
      toolsAssertAgentContent({ ...version, ...change }, major!, this.providers);

      // HR-PERSISTENCE-001: a changed JSON column is written whole.
      const delta = Obj.diffAtomic(change, version);
      if (Object.keys(delta).length === 0) return;

      await this.repository.updateById(
        { ...delta, id: version.id },
        { updateByIdOptions: { transaction }, handlerMeta: meta },
      );
    });

    return true;
  }
}
