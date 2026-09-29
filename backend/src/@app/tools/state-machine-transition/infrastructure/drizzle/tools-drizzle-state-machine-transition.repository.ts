/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition.aurora.yaml
 */
import {
  ToolsCreateStateMachineTransitionInput,
  ToolsStateMachineTransition,
  ToolsUpdateStateMachineTransitionByIdInput,
  ToolsUpdateStateMachineTransitionsInput,
} from '@api/graphql.js';
import { toolsStateMachineTransitionRoleTable } from '@app/tools/state-machine-transition-role/index.js';
import { toolsStateMachineTransitionTable } from '@app/tools/state-machine-transition/infrastructure/drizzle/tools-drizzle-state-machine-transition.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  LiteralObject,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import { and, eq, inArray } from 'drizzle-orm';

@Injectable()
export class ToolsDrizzleStateMachineTransitionRepository extends DrizzleCatalystRepository<
  typeof toolsStateMachineTransitionTable.$inferSelect,
  ToolsStateMachineTransition,
  ToolsCreateStateMachineTransitionInput,
  ToolsUpdateStateMachineTransitionByIdInput,
  ToolsUpdateStateMachineTransitionsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = toolsStateMachineTransitionTable;
    this.queryKey = 'toolsStateMachineTransition';
    this.aggregateName = 'ToolsStateMachineTransition';
  }

  // hook called after create aggregate — persists m2m pivot links (D2)
  async createdAggregateHook(
    aggregate: ToolsCreateStateMachineTransitionInput,
    model: typeof toolsStateMachineTransitionTable.$inferSelect,
    createOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.roleIds) && aggregate.roleIds.length > 0) {
      try {
        const connection = this.getConnection(createOptions);
        await connection
          .insert(toolsStateMachineTransitionRoleTable)
          .values(
            aggregate.roleIds.map((roleId: string) => ({
              roleId,
              stateMachineTransitionId: model.id,
            })),
          );
      } catch (error) {
        console.error('[Error] ToolsDrizzleStateMachineTransitionRepository:', error);
        throw error;
      }
    }
  }

  // hook called after update by id aggregate — reconciles m2m pivot links (D2, successor of model.$set)
  async updatedByIdAggregateHook(
    aggregate: ToolsUpdateStateMachineTransitionByIdInput,
    model: typeof toolsStateMachineTransitionTable.$inferSelect,
    updateByIdOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.roleIds)) {
      try {
        const connection = this.getConnection(updateByIdOptions);
        const existingLinks = await connection.query.toolsStateMachineTransitionRole.findMany({
          where: { stateMachineTransitionId: { eq: model.id } },
        });
        const existingIds = existingLinks.map((link: LiteralObject) => link.roleId as string);
        const nextIds = aggregate.roleIds as string[];
        const idsToAdd = nextIds.filter((id) => !existingIds.includes(id));
        const idsToRemove = existingIds.filter((id) => !nextIds.includes(id));

        if (idsToAdd.length > 0) {
          await connection
            .insert(toolsStateMachineTransitionRoleTable)
            .values(
              idsToAdd.map((roleId: string) => ({ roleId, stateMachineTransitionId: model.id })),
            );
        }

        if (idsToRemove.length > 0) {
          await connection
            .delete(toolsStateMachineTransitionRoleTable)
            .where(
              and(
                eq(toolsStateMachineTransitionRoleTable.stateMachineTransitionId, model.id),
                inArray(toolsStateMachineTransitionRoleTable.roleId, idsToRemove),
              ),
            );
        }
      } catch (error) {
        console.error('[Error] ToolsDrizzleStateMachineTransitionRepository:', error);
        throw error;
      }
    }
  }
}
