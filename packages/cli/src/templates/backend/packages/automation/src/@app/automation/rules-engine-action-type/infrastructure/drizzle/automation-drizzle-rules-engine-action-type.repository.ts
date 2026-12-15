/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-action-type.module.yaml
 */
import {
  AutomationCreateRulesEngineActionTypeInput,
  AutomationRulesEngineActionType,
  AutomationUpdateRulesEngineActionTypeByIdInput,
  AutomationUpdateRulesEngineActionTypesInput,
} from '@api/graphql.js';
import { automationRulesEngineActionTypeTable } from '@app/automation/rules-engine-action-type/infrastructure/drizzle/automation-drizzle-rules-engine-action-type.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class AutomationDrizzleRulesEngineActionTypeRepository extends DrizzleCatalystRepository<
  typeof automationRulesEngineActionTypeTable.$inferSelect,
  AutomationRulesEngineActionType,
  AutomationCreateRulesEngineActionTypeInput,
  AutomationUpdateRulesEngineActionTypeByIdInput,
  AutomationUpdateRulesEngineActionTypesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = automationRulesEngineActionTypeTable;
    this.queryKey = 'automationRulesEngineActionType';
    this.aggregateName = 'AutomationRulesEngineActionType';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
