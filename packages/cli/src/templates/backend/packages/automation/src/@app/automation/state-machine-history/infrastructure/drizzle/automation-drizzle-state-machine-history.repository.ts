/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-history.module.yaml
 */
import {
  AutomationCreateStateMachineHistoryInput,
  AutomationStateMachineHistory,
  AutomationUpdateStateMachineHistoriesInput,
  AutomationUpdateStateMachineHistoryByIdInput,
} from '@api/graphql.js';
import { automationStateMachineHistoryTable } from '@app/automation/state-machine-history/infrastructure/drizzle/automation-drizzle-state-machine-history.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class AutomationDrizzleStateMachineHistoryRepository extends DrizzleCatalystRepository<
  typeof automationStateMachineHistoryTable.$inferSelect,
  AutomationStateMachineHistory,
  AutomationCreateStateMachineHistoryInput,
  AutomationUpdateStateMachineHistoryByIdInput,
  AutomationUpdateStateMachineHistoriesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = automationStateMachineHistoryTable;
    this.queryKey = 'automationStateMachineHistory';
    this.aggregateName = 'AutomationStateMachineHistory';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
