/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code-mailbox.aurora.yaml
 */
import {
  AutomationCreateRulesEngineDestinationCodeMailboxInput,
  AutomationRulesEngineDestinationCodeMailbox,
  AutomationUpdateRulesEngineDestinationCodeMailboxByIdInput,
  AutomationUpdateRulesEngineDestinationCodeMailboxesInput,
} from '@api/graphql.js';
import { automationRulesEngineDestinationCodeMailboxTable } from '@app/automation/rules-engine-destination-code-mailbox/infrastructure/drizzle/automation-drizzle-rules-engine-destination-code-mailbox.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class AutomationDrizzleRulesEngineDestinationCodeMailboxRepository extends DrizzleCatalystRepository<
  typeof automationRulesEngineDestinationCodeMailboxTable.$inferSelect,
  AutomationRulesEngineDestinationCodeMailbox,
  AutomationCreateRulesEngineDestinationCodeMailboxInput,
  AutomationUpdateRulesEngineDestinationCodeMailboxByIdInput,
  AutomationUpdateRulesEngineDestinationCodeMailboxesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = automationRulesEngineDestinationCodeMailboxTable;
    this.queryKey = 'automationRulesEngineDestinationCodeMailbox';
    this.aggregateName = 'AutomationRulesEngineDestinationCodeMailbox';
  }
}
