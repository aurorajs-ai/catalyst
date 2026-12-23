/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-battery-run.module.yaml
 */
import {
  ToolsAgentBatteryRunStatusEnum,
  ToolsAgentVersionStatusEnum,
  ToolsStartAgentBatteryRunInput,
} from '@api/graphql.js';
import { ToolsStartAgentBatteryRunDto } from '@api/tools/agent-battery-run/index.js';
// The files and not the module barrels: see the runner.
import { ToolsDrizzleAgentBatteryRunRepository } from '@app/tools/agent-battery-run/infrastructure/drizzle/tools-drizzle-agent-battery-run.repository.js';
import { ToolsDrizzleAgentCaseRepository } from '@app/tools/agent-case/infrastructure/drizzle/tools-drizzle-agent-case.repository.js';
import { ToolsDrizzleAgentMajorRepository } from '@app/tools/agent-major/infrastructure/drizzle/tools-drizzle-agent-major.repository.js';
import { ToolsDrizzleAgentVersionRepository } from '@app/tools/agent-version/infrastructure/drizzle/tools-drizzle-agent-version.repository.js';
import {
  toolsAgentBatteryCandidateActive,
  toolsAgentBatteryNoCases,
  toolsAgentBatteryRepetitionsInvalid,
  toolsAgentVersionNotFound,
} from '@app/tools/agent/domain/index.js';
import { ToolsDrizzleAgentRepository } from '@app/tools/agent/infrastructure/drizzle/tools-drizzle-agent.repository.js';
import { ToolsAgentBatteryService } from '@app/tools/agent/shared/services/index.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

export interface ToolsAgentBatteryPrincipal {
  accountId: string;
  accountUsername: string;
}

// Odd, so that the majority of the repetitions of a field never ties.
const REPETITIONS = [1, 3, 5];

@Injectable()
export class ToolsStartAgentBatteryRunHandler {
  constructor(
    private readonly repository: ToolsDrizzleAgentBatteryRunRepository,
    private readonly caseRepository: ToolsDrizzleAgentCaseRepository,
    private readonly agentRepository: ToolsDrizzleAgentRepository,
    private readonly majorRepository: ToolsDrizzleAgentMajorRepository,
    private readonly versionRepository: ToolsDrizzleAgentVersionRepository,
    private readonly batteryService: ToolsAgentBatteryService,
  ) {}

  /**
   * Records the battery of a version against the one that is active now and hands it over to run,
   * without waiting for it. Two batteries of one version are two independent ones.
   */
  async main(
    payload: ToolsStartAgentBatteryRunInput | ToolsStartAgentBatteryRunDto,
    principal: ToolsAgentBatteryPrincipal,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    const { id, candidateVersionId } = payload;
    const repetitions = payload.repetitions ?? 1;
    if (!REPETITIONS.includes(repetitions)) throw toolsAgentBatteryRepetitionsInvalid();

    const candidate = await this.versionRepository.findById(candidateVersionId, {
      constraint,
      handlerMeta,
    });
    if (!candidate) throw toolsAgentVersionNotFound(candidateVersionId);
    if (candidate.status === ToolsAgentVersionStatusEnum.ACTIVE) {
      throw toolsAgentBatteryCandidateActive();
    }

    const { majorId } = candidate;
    const testCase = await this.caseRepository.find({
      queryStatement: { where: { majorId: { eq: majorId } } },
      handlerMeta,
    });
    if (!testCase) throw toolsAgentBatteryNoCases();

    const major = await this.majorRepository.findById(majorId, { handlerMeta });
    const agent = await this.agentRepository.findById(major.agentId, { handlerMeta });
    const active = await this.versionRepository.find({
      queryStatement: {
        where: { majorId: { eq: majorId }, status: { eq: ToolsAgentVersionStatusEnum.ACTIVE } },
      },
      handlerMeta,
    });

    await this.repository.create({
      id,
      majorId,
      candidateVersionId,
      activeVersionId: active?.id ?? null,
      repetitions,
      threshold: agent.threshold,
      status: ToolsAgentBatteryRunStatusEnum.PENDING,
      ...principal,
    });

    this.batteryService.start(id);

    return true;
  }
}
