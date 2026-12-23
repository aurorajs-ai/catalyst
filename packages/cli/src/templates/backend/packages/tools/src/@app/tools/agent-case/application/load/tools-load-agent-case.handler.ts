/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-case.module.yaml
 */
import { ToolsLoadAgentCaseInput } from '@api/graphql.js';
import { ToolsLoadAgentCaseDto } from '@api/tools/agent-case/index.js';
// The files and not the module barrels: see the runner.
import { ToolsDrizzleAgentMajorRepository } from '@app/tools/agent-major/infrastructure/drizzle/tools-drizzle-agent-major.repository.js';
import {
  toolsAgentCaseInvalid,
  toolsAgentCaseLoadInvalidFile,
  toolsAgentImportUnknownAgent,
  toolsAgentImportUnknownMajor,
} from '@app/tools/agent/domain/index.js';
import { ToolsDrizzleAgentRepository } from '@app/tools/agent/infrastructure/drizzle/tools-drizzle-agent.repository.js';
import {
  toolsParseAgentCaseFile,
  type ToolsAgentCaseFile,
} from '@app/tools/agent/shared/functions/index.js';
import {
  ToolsAgentCaseService,
  ToolsAgentRegistryService,
  type ToolsAgentCaseRow,
} from '@app/tools/agent/shared/services/index.js';
import { DRIZZLE_CONNECTION, HandlerMeta } from '@aurorajs.dev/core-back';
import { ToolsAgentRunError } from '@bridges/tools/agent/index.js';
import { Inject, Injectable } from '@nestjs/common';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

@Injectable()
export class ToolsLoadAgentCaseHandler {
  constructor(
    @Inject(DRIZZLE_CONNECTION) private readonly db: NodePgDatabase,
    private readonly agentRepository: ToolsDrizzleAgentRepository,
    private readonly majorRepository: ToolsDrizzleAgentMajorRepository,
    private readonly registry: ToolsAgentRegistryService,
    private readonly caseService: ToolsAgentCaseService,
  ) {}

  /** Loads the hand-written cases of a file, all of them or none. */
  async main(
    payload: ToolsLoadAgentCaseInput | ToolsLoadAgentCaseDto,
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    const file = this.parse(payload.content);
    const { code, boundedContext } = file;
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

    const registration = this.registry.find(boundedContext, code, file.major);
    const rows: ToolsAgentCaseRow[] = [];
    for (const [index, testCase] of file.cases.entries()) {
      try {
        rows.push(await this.caseService.prepare(major, registration, testCase));
      } catch (error) {
        if (!(error instanceof ToolsAgentRunError)) throw error;
        throw toolsAgentCaseInvalid(`case ${index + 1} "${testCase.name}"`, error.message);
      }
    }

    await this.db.transaction(async (transaction) => {
      for (const row of rows) await this.caseService.insert(major.id, row, { transaction });
    });

    return true;
  }

  private parse(source: string): ToolsAgentCaseFile {
    try {
      return toolsParseAgentCaseFile(source);
    } catch (error) {
      throw toolsAgentCaseLoadInvalidFile((error as Error).message);
    }
  }
}
