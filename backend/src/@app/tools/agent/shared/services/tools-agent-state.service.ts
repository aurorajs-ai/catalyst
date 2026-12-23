import { ToolsAgentMajor, ToolsAgentMajorStateEnum, ToolsAgentVersion } from '@api/graphql.js';
// The files and not the module barrels: see the runner.
import { ToolsDrizzleAgentMajorRepository } from '@app/tools/agent-major/infrastructure/drizzle/tools-drizzle-agent-major.repository.js';
import { ToolsDrizzleAgentVersionRepository } from '@app/tools/agent-version/infrastructure/drizzle/tools-drizzle-agent-version.repository.js';
import {
  TOOLS_AGENT_PROVIDERS,
  type ToolsAgentProvider,
  type ToolsAgentProviderCheck,
} from '@app/tools/agent/domain/index.js';
import { ToolsAgentRunError, type ToolsAgentRunErrorCode } from '@bridges/tools/agent/index.js';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { toolsAgentCheckInput } from '../functions/tools-agent-check-input.function.js';
import { ToolsAgentVersionLockService } from './tools-agent-version-lock.service.js';

/** What a run that the provider rejected tells the person. The other failures say nothing. */
const ADVICE_BY_CODE: Partial<Record<ToolsAgentRunErrorCode, (v: ToolsAgentVersion) => string>> = {
  MISSING_CONFIGURATION: () => 'Set it and check the state again',
  REJECTED_CREDENTIAL: ({ provider }) =>
    `Check the credential and the credit of the account of the provider "${provider}"`,
  UNUSABLE_MODEL: ({ model }) =>
    `The model ${model} cannot be used: activate a version with another model`,
};

type State = Pick<ToolsAgentMajor, 'state' | 'stateMessage'> &
  Partial<Pick<ToolsAgentMajor, 'modelRetiresAt' | 'modelWarning'>>;

function stateOf({ ok, message, modelRetiresAt, modelWarning }: ToolsAgentProviderCheck): State {
  return {
    state: ok ? ToolsAgentMajorStateEnum.READY : ToolsAgentMajorStateEnum.ERROR,
    stateMessage: ok ? null : message,
    modelRetiresAt: modelRetiresAt ?? null,
    modelWarning: modelWarning ?? null,
  };
}

/**
 * The state of a major version, which is information for people: nothing reads it to decide
 * whether an agent runs. It always describes the active version, so a result of another one is
 * dropped. Several instances may write it at once; the last write is as good as any.
 */
@Injectable()
export class ToolsAgentStateService {
  private readonly logger = new Logger(ToolsAgentStateService.name);

  constructor(
    private readonly majorRepository: ToolsDrizzleAgentMajorRepository,
    private readonly versionRepository: ToolsDrizzleAgentVersionRepository,
    private readonly lock: ToolsAgentVersionLockService,
    @Inject(TOOLS_AGENT_PROVIDERS) private readonly providers: ToolsAgentProvider[],
  ) {}

  /** Never rejects: one major that cannot be checked leaves the others to their own check. */
  async checkAll(majorIds: string[]): Promise<void> {
    await Promise.all(
      majorIds.map((majorId) =>
        this.check(majorId).catch((error: unknown) => this.logFailure(majorId, error)),
      ),
    );
  }

  /** Asks the provider of the active version, which spends no tokens, and records the answer. */
  async check(majorId: string): Promise<void> {
    const version = await this.versionRepository.find({
      queryStatement: { where: { majorId: { eq: majorId }, status: { eq: 'ACTIVE' } } },
    });
    const major = version && (await this.majorRepository.findById(majorId));
    if (!major) return;

    const provider = this.providers.find((candidate) => candidate.name === version.provider);
    const result = provider
      ? await provider.check(toolsAgentCheckInput(version, major))
      : {
          ok: false,
          message: `The provider "${version.provider}" has no adapter in this installation`,
        };

    await this.writeIfActive(majorId, version.id, stateOf(result));
  }

  /**
   * Records a check made to admit a version, once it is the active one. It never throws: the
   * activation happened, whatever becomes of this information.
   */
  async save(majorId: string, versionId: string, check: ToolsAgentProviderCheck): Promise<void> {
    await this.tryWrite(majorId, versionId, stateOf(check));
  }

  /**
   * What a run that reached the provider says about the agent: ready without an error, in error
   * when the provider rejected the credential, the account or the model. A normal run finds the
   * state it expects and writes nothing. It never throws: a run does not depend on the state.
   */
  async recordRun(
    run: { major: ToolsAgentMajor; version: ToolsAgentVersion; isPinned: boolean },
    error?: ToolsAgentRunError,
  ): Promise<void> {
    const { major, version } = run;
    const advice = error && ADVICE_BY_CODE[error.code];
    if (run.isPinned || (error && !advice)) return;

    const state = error
      ? {
          state: ToolsAgentMajorStateEnum.ERROR,
          stateMessage: `${error.message}. ${advice!(version)}`,
        }
      : { state: ToolsAgentMajorStateEnum.READY, stateMessage: null };
    if (major.state === state.state && (major.stateMessage ?? null) === state.stateMessage) return;

    await this.tryWrite(major.id, version.id, state);
  }

  // For what only informs: the call that leads here has already done its work.
  private async tryWrite(majorId: string, versionId: string, state: State): Promise<void> {
    try {
      await this.writeIfActive(majorId, versionId, state);
    } catch (error) {
      this.logFailure(majorId, error);
    }
  }

  // Under the lock of the activation, so that a version activated meanwhile is seen.
  private async writeIfActive(majorId: string, versionId: string, state: State): Promise<void> {
    await this.lock.run(majorId, async (transaction) => {
      // Every read on this connection too: a second one per write would exhaust the pool.
      const handlerMeta = { repositoryOptions: { transaction } };
      const version = await this.versionRepository.findById(versionId, { handlerMeta });
      if (version?.status !== 'ACTIVE') return;

      await this.majorRepository.updateById(
        { id: majorId, ...state, checkedAt: new Date().toISOString() },
        { updateByIdOptions: { transaction }, handlerMeta },
      );
    });
  }

  // Only the name of the failure: the message of a database error holds the values it was writing.
  private logFailure(majorId: string, error: unknown): void {
    const name = error instanceof Error ? error.name : typeof error;
    this.logger.error(`The state of the agent major ${majorId} could not be recorded (${name})`);
  }
}
