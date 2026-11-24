/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition.module.yaml
 */
import {
  AutomationCreateStateMachineTransitionInput,
  AutomationStateMachineTransition,
  AutomationUpdateStateMachineTransitionByIdInput,
  AutomationUpdateStateMachineTransitionsInput,
} from '@api/graphql.js';
import { automationStateMachineTransitionRoleTable } from '@app/automation/state-machine-transition-role/infrastructure/drizzle/automation-drizzle-state-machine-transition-role.schema.js';
import { automationStateMachineTransitionTable } from '@app/automation/state-machine-transition/infrastructure/drizzle/automation-drizzle-state-machine-transition.schema.js';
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
export class AutomationDrizzleStateMachineTransitionRepository extends DrizzleCatalystRepository<
  typeof automationStateMachineTransitionTable.$inferSelect,
  AutomationStateMachineTransition,
  AutomationCreateStateMachineTransitionInput,
  AutomationUpdateStateMachineTransitionByIdInput,
  AutomationUpdateStateMachineTransitionsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = automationStateMachineTransitionTable;
    this.queryKey = 'automationStateMachineTransition';
    this.aggregateName = 'AutomationStateMachineTransition';
  }

  // hook called after create aggregate — persists m2m pivot links (D2)
  async createdAggregateHook(
    aggregate: AutomationCreateStateMachineTransitionInput,
    model: typeof automationStateMachineTransitionTable.$inferSelect,
    createOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.roleIds) && aggregate.roleIds.length > 0) {
      try {
        const connection = this.getConnection(createOptions);
        await connection
          .insert(automationStateMachineTransitionRoleTable)
          .values(
            aggregate.roleIds.map((roleId: string) => ({
              roleId,
              stateMachineTransitionId: model.id,
            })),
          );
      } catch (error) {
        console.error('[Error] AutomationDrizzleStateMachineTransitionRepository:', error);
        throw error;
      }
    }
  }

  // hook called after update by id aggregate — reconciles m2m pivot links (D2, successor of model.$set)
  async updatedByIdAggregateHook(
    aggregate: AutomationUpdateStateMachineTransitionByIdInput,
    model: typeof automationStateMachineTransitionTable.$inferSelect,
    updateByIdOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.roleIds)) {
      try {
        const connection = this.getConnection(updateByIdOptions);
        const existingLinks = await connection.query.automationStateMachineTransitionRole.findMany({
          where: { stateMachineTransitionId: { eq: model.id } },
        });
        const existingIds = existingLinks.map((link: LiteralObject) => link.roleId as string);
        const nextIds = aggregate.roleIds as string[];
        const idsToAdd = nextIds.filter((id) => !existingIds.includes(id));
        const idsToRemove = existingIds.filter((id) => !nextIds.includes(id));

        if (idsToAdd.length > 0) {
          await connection
            .insert(automationStateMachineTransitionRoleTable)
            .values(
              idsToAdd.map((roleId: string) => ({ roleId, stateMachineTransitionId: model.id })),
            );
        }

        if (idsToRemove.length > 0) {
          await connection
            .delete(automationStateMachineTransitionRoleTable)
            .where(
              and(
                eq(automationStateMachineTransitionRoleTable.stateMachineTransitionId, model.id),
                inArray(automationStateMachineTransitionRoleTable.roleId, idsToRemove),
              ),
            );
        }
      } catch (error) {
        console.error('[Error] AutomationDrizzleStateMachineTransitionRepository:', error);
        throw error;
      }
    }
  }
}
