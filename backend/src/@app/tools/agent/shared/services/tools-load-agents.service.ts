import { ToolsAgentVersionStatusEnum } from '@api/graphql.js';
import { ToolsDrizzleAgentActivationRepository } from '@app/tools/agent-activation/index.js';
import { ToolsDrizzleAgentMajorRepository } from '@app/tools/agent-major/index.js';
import { ToolsDrizzleAgentVersionRepository } from '@app/tools/agent-version/index.js';
import type { ToolsCreateAgentPayload } from '@app/tools/agent/application/tools-agent.payload-types.js';
import { ToolsDrizzleAgentRepository } from '@app/tools/agent/infrastructure/drizzle/tools-drizzle-agent.repository.js';
import { DRIZZLE_CONNECTION, HandlerMeta, uuid, WithSystemContext } from '@aurorajs.dev/core-back';
import type { ToolsAgentDefinition } from '@bridges/tools/agent/index.js';
import { Inject, Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { ToolsAgentRegistryService } from './tools-agent-registry.service.js';
import { ToolsAgentStateService } from './tools-agent-state.service.js';

/**
 * Writes at boot what the code declares and the database lacks. The database owns the content: a
 * registered major version never has a version changed from here.
 */
@Injectable()
export class ToolsLoadAgentsService implements OnApplicationBootstrap {
  constructor(
    @Inject(DRIZZLE_CONNECTION) private readonly db: NodePgDatabase,
    private readonly registry: ToolsAgentRegistryService,
    private readonly agentRepository: ToolsDrizzleAgentRepository,
    private readonly majorRepository: ToolsDrizzleAgentMajorRepository,
    private readonly versionRepository: ToolsDrizzleAgentVersionRepository,
    private readonly activationRepository: ToolsDrizzleAgentActivationRepository,
    private readonly stateService: ToolsAgentStateService,
  ) {}

  @WithSystemContext('tools.agent-loader')
  async onApplicationBootstrap(): Promise<void> {
    const definitions = this.registry.registrations().map(({ definition }) => definition);
    if (definitions.length === 0) return;

    const majorIds: string[] = [];
    await this.db.transaction(async (transaction) => {
      // Blocking: an instance that waits must then see what the other one wrote.
      await transaction.execute(sql`SELECT pg_advisory_xact_lock(hashtext('tools.agent-loader'))`);
      for (const definition of definitions) {
        majorIds.push(await this.load(definition, transaction));
      }
    });

    // Not awaited: a slow provider must not delay the application.
    void this.stateService.checkAll(majorIds);
  }

  /** @rule BR-TOOLS-AGENT-001 */
  private async load(
    definition: ToolsAgentDefinition<unknown, unknown>,
    transaction: unknown,
  ): Promise<string> {
    const { code, boundedContext, major, comparators, notStored, shapeHash } = definition;
    const handlerMeta: HandlerMeta = { repositoryOptions: { transaction } };
    const write = { createOptions: { transaction } };

    const agent = await this.agentRepository.find({
      queryStatement: { where: { code: { eq: code }, boundedContext: { eq: boundedContext } } },
      handlerMeta,
    });
    const agentId = agent?.id ?? uuid();
    if (!agent) {
      const row: ToolsCreateAgentPayload = { id: agentId, code, boundedContext, threshold: 0 };
      await this.agentRepository.create(row, write);
    }

    const majors = await this.majorRepository.get({
      queryStatement: { where: { agentId: { eq: agentId } } },
      handlerMeta,
    });
    const registered = majors.find((row) => row.number === major);

    if (registered) {
      if (registered.shapeHash !== shapeHash) {
        const next = Math.max(major, ...majors.map((row) => row.number)) + 1;
        throw new Error(
          `Agent ${boundedContext}/${code}: the shape of major version ${major} changed. ` +
            `Declare major version ${next} in its .agent file`,
        );
      }
      // The hash ignores these marks and how the schema is written: order and spelling of a union.
      await this.majorRepository.updateById(
        { id: registered.id, outputSchema: definition.outputSchema, comparators, notStored },
        {
          updateByIdOptions: { transaction },
          handlerMeta,
        },
      );
      return registered.id;
    }

    const majorId = uuid();
    await this.majorRepository.create(
      {
        id: majorId,
        agentId,
        number: major,
        inputDefinition: definition.input,
        outputSchema: definition.outputSchema,
        comparators,
        notStored,
        shapeHash,
      },
      write,
    );

    const versionId = uuid();
    const { provider, model, effort, maxTokens, systemPrompt, messageTemplate, descriptions } =
      definition.content;
    await this.versionRepository.create(
      {
        id: versionId,
        majorId,
        minor: 0,
        status: ToolsAgentVersionStatusEnum.ACTIVE,
        provider,
        model,
        effort,
        maxTokens,
        systemPrompt,
        messageTemplate,
        descriptions,
      },
      write,
    );
    await this.activationRepository.create({ id: uuid(), versionId }, write);

    return majorId;
  }
}
