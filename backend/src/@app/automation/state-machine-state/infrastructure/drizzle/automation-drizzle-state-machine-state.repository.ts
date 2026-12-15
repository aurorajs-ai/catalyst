/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-state.module.yaml
 */
import {
  AutomationCreateStateMachineStateInput,
  AutomationStateMachineState,
  AutomationUpdateStateMachineStateByIdInput,
  AutomationUpdateStateMachineStatesInput,
} from '@api/graphql.js';
import { automationStateMachineStateTable } from '@app/automation/state-machine-state/infrastructure/drizzle/automation-drizzle-state-machine-state.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class AutomationDrizzleStateMachineStateRepository extends DrizzleCatalystRepository<
  typeof automationStateMachineStateTable.$inferSelect,
  AutomationStateMachineState,
  AutomationCreateStateMachineStateInput,
  AutomationUpdateStateMachineStateByIdInput,
  AutomationUpdateStateMachineStatesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = automationStateMachineStateTable;
    this.queryKey = 'automationStateMachineState';
    this.aggregateName = 'AutomationStateMachineState';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
