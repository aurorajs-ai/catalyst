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
  AuditingSideEffectEvent,
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  LiteralObject,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import { and, eq, getColumns, inArray } from 'drizzle-orm';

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
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = automationStateMachineTransitionTable;
    this.queryKey = 'automationStateMachineTransition';
    this.aggregateName = 'AutomationStateMachineTransition';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
    this.hasAuditedPivots = true;
  }

  private roleIdsPivotAudit() {
    return {
      aggregateName: 'AutomationStateMachineTransitionRole',
      columns: Object.keys(getColumns(automationStateMachineTransitionRoleTable)),
      auditing: {
        writer: this.auditingWriter,
        excludedFields: [],
        maskedFields: [],
      },
    };
  }

  // hook called after create aggregate — persists m2m pivot links (D2)
  async createdAggregateHook(
    aggregate: AutomationCreateStateMachineTransitionInput,
    model: typeof automationStateMachineTransitionTable.$inferSelect,
    createOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.roleIds) && aggregate.roleIds.length > 0) {
      const connection = this.getConnection(createOptions);
      const links = aggregate.roleIds.map((roleId: string) => ({
        roleId,
        stateMachineTransitionId: model.id,
      }));
      await connection.insert(automationStateMachineTransitionRoleTable).values(links);
      await this.recordPivotLinks(
        this.roleIdsPivotAudit(),
        AuditingSideEffectEvent.BULK_CREATED,
        links,
        createOptions,
      );
    }
  }

  // hook called after update by id aggregate — reconciles m2m pivot links (D2, successor of model.$set)
  async updatedByIdAggregateHook(
    aggregate: AutomationUpdateStateMachineTransitionByIdInput,
    model: typeof automationStateMachineTransitionTable.$inferSelect,
    updateByIdOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.roleIds)) {
      const connection = this.getConnection(updateByIdOptions);
      const existingLinks = await connection.query.automationStateMachineTransitionRole.findMany({
        where: { stateMachineTransitionId: { eq: model.id } },
      });
      const existingIds = existingLinks.map((link: LiteralObject) => link.roleId as string);
      const nextIds = aggregate.roleIds as string[];
      const idsToAdd = nextIds.filter((id) => !existingIds.includes(id));
      const idsToRemove = existingIds.filter((id) => !nextIds.includes(id));

      if (idsToAdd.length > 0) {
        const links = idsToAdd.map((roleId: string) => ({
          roleId,
          stateMachineTransitionId: model.id,
        }));
        await connection.insert(automationStateMachineTransitionRoleTable).values(links);
        await this.recordPivotLinks(
          this.roleIdsPivotAudit(),
          AuditingSideEffectEvent.BULK_CREATED,
          links,
          updateByIdOptions,
        );
      }

      if (idsToRemove.length > 0) {
        const linksToRemove = existingLinks.filter((link: LiteralObject) =>
          idsToRemove.includes(link.roleId as string),
        );
        await connection
          .delete(automationStateMachineTransitionRoleTable)
          .where(
            and(
              eq(automationStateMachineTransitionRoleTable.stateMachineTransitionId, model.id),
              inArray(automationStateMachineTransitionRoleTable.roleId, idsToRemove),
            ),
          );
        await this.recordPivotLinks(
          this.roleIdsPivotAudit(),
          AuditingSideEffectEvent.BULK_DELETED,
          linksToRemove,
          updateByIdOptions,
        );
      }
    }
  }

  // hook called before delete aggregates — records the links of audited pivots the delete cascades
  async deletingAggregateHook(
    readModels: () => Promise<(typeof automationStateMachineTransitionTable.$inferSelect)[]>,
    deleteOptions?: LiteralObject,
  ): Promise<void> {
    const ids = (await readModels()).map((model) => model.id);
    if (ids.length === 0) return;
    const connection = this.getConnection(deleteOptions);
    const roleIdsLinks = await connection.query.automationStateMachineTransitionRole.findMany({
      where: { stateMachineTransitionId: { in: ids } },
    });
    await this.recordPivotLinks(
      this.roleIdsPivotAudit(),
      AuditingSideEffectEvent.BULK_DELETED,
      roleIdsLinks,
      deleteOptions,
    );
  }
}
