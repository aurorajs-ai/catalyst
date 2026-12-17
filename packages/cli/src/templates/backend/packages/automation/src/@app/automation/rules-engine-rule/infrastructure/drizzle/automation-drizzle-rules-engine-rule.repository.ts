/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-rule.module.yaml
 */
import {
  AutomationCreateRulesEngineRuleInput,
  AutomationRulesEngineRule,
  AutomationUpdateRulesEngineRuleByIdInput,
  AutomationUpdateRulesEngineRulesInput,
} from '@api/graphql.js';
import { automationRulesEngineRuleTable } from '@app/automation/rules-engine-rule/infrastructure/drizzle/automation-drizzle-rules-engine-rule.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class AutomationDrizzleRulesEngineRuleRepository extends DrizzleCatalystRepository<
  typeof automationRulesEngineRuleTable.$inferSelect,
  AutomationRulesEngineRule,
  AutomationCreateRulesEngineRuleInput,
  AutomationUpdateRulesEngineRuleByIdInput,
  AutomationUpdateRulesEngineRulesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = automationRulesEngineRuleTable;
    this.queryKey = 'automationRulesEngineRule';
    this.aggregateName = 'AutomationRulesEngineRule';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
