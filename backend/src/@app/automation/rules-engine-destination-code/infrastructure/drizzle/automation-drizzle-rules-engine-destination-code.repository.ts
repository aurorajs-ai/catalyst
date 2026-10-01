/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code.aurora.yaml
 */
import {
  AutomationCreateRulesEngineDestinationCodeInput,
  AutomationRulesEngineDestinationCode,
  AutomationUpdateRulesEngineDestinationCodeByIdInput,
  AutomationUpdateRulesEngineDestinationCodesInput,
} from '@api/graphql.js';
import { automationRulesEngineDestinationCodeMailboxTable } from '@app/automation/rules-engine-destination-code-mailbox/index.js';
import { automationRulesEngineDestinationCodeTable } from '@app/automation/rules-engine-destination-code/infrastructure/drizzle/automation-drizzle-rules-engine-destination-code.schema.js';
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
export class AutomationDrizzleRulesEngineDestinationCodeRepository extends DrizzleCatalystRepository<
  typeof automationRulesEngineDestinationCodeTable.$inferSelect,
  AutomationRulesEngineDestinationCode,
  AutomationCreateRulesEngineDestinationCodeInput,
  AutomationUpdateRulesEngineDestinationCodeByIdInput,
  AutomationUpdateRulesEngineDestinationCodesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = automationRulesEngineDestinationCodeTable;
    this.queryKey = 'automationRulesEngineDestinationCode';
    this.aggregateName = 'AutomationRulesEngineDestinationCode';
  }

  // hook called after create aggregate — persists m2m pivot links (D2)
  async createdAggregateHook(
    aggregate: AutomationCreateRulesEngineDestinationCodeInput,
    model: typeof automationRulesEngineDestinationCodeTable.$inferSelect,
    createOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.mailboxIds) && aggregate.mailboxIds.length > 0) {
      try {
        const connection = this.getConnection(createOptions);
        await connection
          .insert(automationRulesEngineDestinationCodeMailboxTable)
          .values(
            aggregate.mailboxIds.map((mailboxId: string) => ({
              mailboxId,
              rulesEngineDestinationCodeId: model.id,
            })),
          );
      } catch (error) {
        console.error('[Error] AutomationDrizzleRulesEngineDestinationCodeRepository:', error);
        throw error;
      }
    }
  }

  // hook called after update by id aggregate — reconciles m2m pivot links (D2, successor of model.$set)
  async updatedByIdAggregateHook(
    aggregate: AutomationUpdateRulesEngineDestinationCodeByIdInput,
    model: typeof automationRulesEngineDestinationCodeTable.$inferSelect,
    updateByIdOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.mailboxIds)) {
      try {
        const connection = this.getConnection(updateByIdOptions);
        const existingLinks =
          await connection.query.automationRulesEngineDestinationCodeMailbox.findMany({
            where: { rulesEngineDestinationCodeId: { eq: model.id } },
          });
        const existingIds = existingLinks.map((link: LiteralObject) => link.mailboxId as string);
        const nextIds = aggregate.mailboxIds as string[];
        const idsToAdd = nextIds.filter((id) => !existingIds.includes(id));
        const idsToRemove = existingIds.filter((id) => !nextIds.includes(id));

        if (idsToAdd.length > 0) {
          await connection
            .insert(automationRulesEngineDestinationCodeMailboxTable)
            .values(
              idsToAdd.map((mailboxId: string) => ({
                mailboxId,
                rulesEngineDestinationCodeId: model.id,
              })),
            );
        }

        if (idsToRemove.length > 0) {
          await connection
            .delete(automationRulesEngineDestinationCodeMailboxTable)
            .where(
              and(
                eq(
                  automationRulesEngineDestinationCodeMailboxTable.rulesEngineDestinationCodeId,
                  model.id,
                ),
                inArray(automationRulesEngineDestinationCodeMailboxTable.mailboxId, idsToRemove),
              ),
            );
        }
      } catch (error) {
        console.error('[Error] AutomationDrizzleRulesEngineDestinationCodeRepository:', error);
        throw error;
      }
    }
  }
}
