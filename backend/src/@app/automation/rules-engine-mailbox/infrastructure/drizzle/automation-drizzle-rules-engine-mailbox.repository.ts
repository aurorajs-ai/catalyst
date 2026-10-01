/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-mailbox.aurora.yaml
 */
import {
  AutomationCreateRulesEngineMailboxInput,
  AutomationRulesEngineMailbox,
  AutomationUpdateRulesEngineMailboxByIdInput,
  AutomationUpdateRulesEngineMailboxesInput,
} from '@api/graphql.js';
import { automationRulesEngineMailboxTable } from '@app/automation/rules-engine-mailbox/infrastructure/drizzle/automation-drizzle-rules-engine-mailbox.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class AutomationDrizzleRulesEngineMailboxRepository extends DrizzleCatalystRepository<
  typeof automationRulesEngineMailboxTable.$inferSelect,
  AutomationRulesEngineMailbox,
  AutomationCreateRulesEngineMailboxInput,
  AutomationUpdateRulesEngineMailboxByIdInput,
  AutomationUpdateRulesEngineMailboxesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = automationRulesEngineMailboxTable;
    this.queryKey = 'automationRulesEngineMailbox';
    this.aggregateName = 'AutomationRulesEngineMailbox';
  }
}
