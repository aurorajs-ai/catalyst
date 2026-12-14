/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-decision.module.yaml
 */
import {
  AutomationCreateRulesEngineDecisionInput,
  AutomationRulesEngineDecision,
  AutomationUpdateRulesEngineDecisionByIdInput,
  AutomationUpdateRulesEngineDecisionsInput,
} from '@api/graphql.js';
import { automationRulesEngineDecisionTable } from '@app/automation/rules-engine-decision/infrastructure/drizzle/automation-drizzle-rules-engine-decision.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class AutomationDrizzleRulesEngineDecisionRepository extends DrizzleCatalystRepository<
  typeof automationRulesEngineDecisionTable.$inferSelect,
  AutomationRulesEngineDecision,
  AutomationCreateRulesEngineDecisionInput,
  AutomationUpdateRulesEngineDecisionByIdInput,
  AutomationUpdateRulesEngineDecisionsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = automationRulesEngineDecisionTable;
    this.queryKey = 'automationRulesEngineDecision';
    this.aggregateName = 'AutomationRulesEngineDecision';
  }
}
