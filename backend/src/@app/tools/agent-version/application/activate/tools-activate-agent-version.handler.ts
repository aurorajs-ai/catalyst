/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-version.module.yaml
 */
import {
  ToolsActivateAgentVersionInput,
  ToolsAgentBatteryRunStatusEnum,
  ToolsAgentVersion,
  ToolsAgentVersionStatusEnum,
} from '@api/graphql.js';
import { ToolsActivateAgentVersionDto } from '@api/tools/agent-version/index.js';
import { ToolsDrizzleAgentActivationRepository } from '@app/tools/agent-activation/infrastructure/drizzle/tools-drizzle-agent-activation.repository.js';
import { ToolsDrizzleAgentBatteryResultRepository } from '@app/tools/agent-battery-result/infrastructure/drizzle/tools-drizzle-agent-battery-result.repository.js';
import { ToolsDrizzleAgentBatteryRunRepository } from '@app/tools/agent-battery-run/infrastructure/drizzle/tools-drizzle-agent-battery-run.repository.js';
import { ToolsDrizzleAgentVersionRepository } from '@app/tools/agent-version/infrastructure/drizzle/tools-drizzle-agent-version.repository.js';
import {
  TOOLS_AGENT_PROVIDERS,
  toolsAgentActivationReasonRequired,
  toolsAgentActivationRegression,
  toolsAgentProviderCheckFailed,
  toolsAgentProviderUnavailable,
  toolsAgentVersionAlreadyActive,
  toolsAgentVersionChanged,
  toolsAgentVersionNotFound,
  type ToolsAgentProvider,
  type ToolsAgentProviderCheck,
} from '@app/tools/agent/domain/index.js';
import { toolsCompareAgentBatteryHits } from '@app/tools/agent/shared/functions/index.js';
// The file and not the module barrel: it reaches the check-state handler and back to the services.
import { ToolsDrizzleAgentMajorRepository } from '@app/tools/agent-major/infrastructure/drizzle/tools-drizzle-agent-major.repository.js';
import { toolsAgentCheckInput } from '@app/tools/agent/shared/functions/tools-agent-check-input.function.js';
import {
  ToolsAgentStateService,
  ToolsAgentVersionLockService,
} from '@app/tools/agent/shared/services/index.js';
import { HandlerMeta, QueryStatement, uuid } from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

export interface ToolsAgentActivationPrincipal {
  accountId: string;
  accountUsername: string;
}

@Injectable()
export class ToolsActivateAgentVersionHandler {
  constructor(
    private readonly repository: ToolsDrizzleAgentVersionRepository,
    private readonly majorRepository: ToolsDrizzleAgentMajorRepository,
    private readonly activationRepository: ToolsDrizzleAgentActivationRepository,
    private readonly batteryRunRepository: ToolsDrizzleAgentBatteryRunRepository,
    private readonly batteryResultRepository: ToolsDrizzleAgentBatteryResultRepository,
    private readonly lock: ToolsAgentVersionLockService,
    private readonly stateService: ToolsAgentStateService,
    @Inject(TOOLS_AGENT_PROVIDERS) private readonly providers: ToolsAgentProvider[],
  ) {}

  /** Activates a draft, or rolls back to a retired version. */
  async main(
    payload: ToolsActivateAgentVersionInput | ToolsActivateAgentVersionDto,
    principal: ToolsAgentActivationPrincipal,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    const found = await this.repository.findById(payload.id, { constraint, handlerMeta });
    if (!found) throw toolsAgentVersionNotFound(payload.id);
    if (found.status === ToolsAgentVersionStatusEnum.ACTIVE) throw toolsAgentVersionAlreadyActive();

    // Before the transaction: a provider call must not hold the lock of the major version.
    const checked = await this.check(found);

    await this.lock.run(found.majorId, async (transaction) => {
      const meta: HandlerMeta = { ...handlerMeta, repositoryOptions: { transaction } };
      const version = await this.repository.findById(found.id, { handlerMeta: meta });
      if (!version) throw toolsAgentVersionNotFound(found.id);
      if (version.status === ToolsAgentVersionStatusEnum.ACTIVE) {
        throw toolsAgentVersionAlreadyActive();
      }
      const asked = ['provider', 'model', 'effort', 'maxTokens'] as const;
      if (asked.some((key) => version[key] !== found[key])) throw toolsAgentVersionChanged();

      const active = await this.repository.find({
        queryStatement: {
          where: {
            majorId: { eq: version.majorId },
            status: { eq: ToolsAgentVersionStatusEnum.ACTIVE },
          },
        },
        handlerMeta: meta,
      });
      const reason = payload.reason?.trim() || null;
      const batteryRunId = await this.assessBattery(version, active, reason, meta);
      const write = { updateByIdOptions: { transaction }, handlerMeta: meta };

      // Retired first: the database allows one active version per major at every statement.
      if (active) {
        await this.repository.updateById(
          { id: active.id, status: ToolsAgentVersionStatusEnum.RETIRED },
          write,
        );
      }
      await this.repository.updateById(
        { id: version.id, status: ToolsAgentVersionStatusEnum.ACTIVE },
        write,
      );
      await this.activationRepository.create(
        {
          id: uuid(),
          versionId: version.id,
          previousVersionId: active?.id ?? null,
          accountId: principal.accountId,
          accountUsername: principal.accountUsername,
          batteryRunId,
          reason,
        },
        { createOptions: { transaction } },
      );
    });

    // The check that admitted the version is its state now that it is the active one.
    await this.stateService.save(found.majorId, found.id, checked);

    return true;
  }

  private async check(version: ToolsAgentVersion): Promise<ToolsAgentProviderCheck> {
    const provider = this.providers.find((candidate) => candidate.name === version.provider);
    if (!provider) throw toolsAgentProviderUnavailable(version.provider);

    const major = await this.majorRepository.findById(version.majorId);
    const result = await provider.check(toolsAgentCheckInput(version, major));
    if (!result.ok) throw toolsAgentProviderCheckFailed(result.message ?? provider.name);

    return result;
  }

  /**
   * The battery the activation relies on: the last one that compared this version, as it is now,
   * with the active one. Without a passed one a reason is demanded.
   *
   * @rule BR-TOOLS-AGENT-004
   */
  private async assessBattery(
    version: ToolsAgentVersion,
    active: ToolsAgentVersion | null,
    reason: string | null,
    meta: HandlerMeta,
  ): Promise<string | null> {
    const latest = active
      ? await this.batteryRunRepository.find({
          queryStatement: {
            where: {
              candidateVersionId: { eq: version.id },
              activeVersionId: { eq: active.id },
              status: { eq: ToolsAgentBatteryRunStatusEnum.COMPLETED },
            },
            order: [{ field: 'rowId', dir: 'desc' }],
          },
          handlerMeta: meta,
        })
      : null;
    // One started before the last change tested other content; a status change moves `updatedAt`
    // too. Not a `where` clause: the criteria cuts timestamp filter values down to the second.
    const battery =
      latest && Date.parse(latest.createdAt) >= Date.parse(version.updatedAt) ? latest : null;
    const comparison = battery
      ? toolsCompareAgentBatteryHits({
          results: await this.batteryResultRepository.get({
            queryStatement: { where: { batteryRunId: { eq: battery.id } } },
            handlerMeta: meta,
          }),
          candidateVersionId: version.id,
          activeVersionId: active!.id,
          threshold: battery.threshold,
        })
      : null;

    if (!comparison?.hasPassed && !reason) {
      if (comparison?.worseFields.length) {
        throw toolsAgentActivationRegression(comparison.worseFields);
      }
      throw toolsAgentActivationReasonRequired();
    }

    return comparison?.comparedCases ? battery!.id : null;
  }
}
