/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-machine.module.yaml
 */
import {
  AutomationCreateStateMachineMachineInput,
  AutomationStateMachineMachine,
  AutomationUpdateStateMachineMachineByIdInput,
  AutomationUpdateStateMachineMachinesInput,
} from '@api/graphql.js';
import { automationStateMachineMachineTable } from '@app/automation/state-machine-machine/infrastructure/drizzle/automation-drizzle-state-machine-machine.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class AutomationDrizzleStateMachineMachineRepository extends DrizzleCatalystRepository<
  typeof automationStateMachineMachineTable.$inferSelect,
  AutomationStateMachineMachine,
  AutomationCreateStateMachineMachineInput,
  AutomationUpdateStateMachineMachineByIdInput,
  AutomationUpdateStateMachineMachinesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = automationStateMachineMachineTable;
    this.queryKey = 'automationStateMachineMachine';
    this.aggregateName = 'AutomationStateMachineMachine';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
