/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-action.module.yaml
 */
import {
  AutomationCreateRulesEngineActionInput,
  AutomationRulesEngineAction,
  AutomationUpdateRulesEngineActionByIdInput,
  AutomationUpdateRulesEngineActionsInput,
} from '@api/graphql.js';
import { automationRulesEngineActionTable } from '@app/automation/rules-engine-action/infrastructure/drizzle/automation-drizzle-rules-engine-action.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class AutomationDrizzleRulesEngineActionRepository extends DrizzleCatalystRepository<
  typeof automationRulesEngineActionTable.$inferSelect,
  AutomationRulesEngineAction,
  AutomationCreateRulesEngineActionInput,
  AutomationUpdateRulesEngineActionByIdInput,
  AutomationUpdateRulesEngineActionsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = automationRulesEngineActionTable;
    this.queryKey = 'automationRulesEngineAction';
    this.aggregateName = 'AutomationRulesEngineAction';
  }
}
