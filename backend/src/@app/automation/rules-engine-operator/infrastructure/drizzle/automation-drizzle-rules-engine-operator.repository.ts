/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-operator.module.yaml
 */
import {
  AutomationCreateRulesEngineOperatorInput,
  AutomationRulesEngineOperator,
  AutomationUpdateRulesEngineOperatorByIdInput,
  AutomationUpdateRulesEngineOperatorsInput,
} from '@api/graphql.js';
import { automationRulesEngineOperatorTable } from '@app/automation/rules-engine-operator/infrastructure/drizzle/automation-drizzle-rules-engine-operator.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class AutomationDrizzleRulesEngineOperatorRepository extends DrizzleCatalystRepository<
  typeof automationRulesEngineOperatorTable.$inferSelect,
  AutomationRulesEngineOperator,
  AutomationCreateRulesEngineOperatorInput,
  AutomationUpdateRulesEngineOperatorByIdInput,
  AutomationUpdateRulesEngineOperatorsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = automationRulesEngineOperatorTable;
    this.queryKey = 'automationRulesEngineOperator';
    this.aggregateName = 'AutomationRulesEngineOperator';
  }
}
