/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-condition.module.yaml
 */
import {
  AutomationCreateRulesEngineConditionInput,
  AutomationRulesEngineCondition,
  AutomationUpdateRulesEngineConditionByIdInput,
  AutomationUpdateRulesEngineConditionsInput,
} from '@api/graphql.js';
import { automationRulesEngineConditionTable } from '@app/automation/rules-engine-condition/infrastructure/drizzle/automation-drizzle-rules-engine-condition.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class AutomationDrizzleRulesEngineConditionRepository extends DrizzleCatalystRepository<
  typeof automationRulesEngineConditionTable.$inferSelect,
  AutomationRulesEngineCondition,
  AutomationCreateRulesEngineConditionInput,
  AutomationUpdateRulesEngineConditionByIdInput,
  AutomationUpdateRulesEngineConditionsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = automationRulesEngineConditionTable;
    this.queryKey = 'automationRulesEngineCondition';
    this.aggregateName = 'AutomationRulesEngineCondition';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
