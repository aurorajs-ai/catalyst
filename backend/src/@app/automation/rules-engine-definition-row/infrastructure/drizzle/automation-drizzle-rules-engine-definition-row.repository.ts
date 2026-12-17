/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-row.module.yaml
 */
import {
  AutomationCreateRulesEngineDefinitionRowInput,
  AutomationRulesEngineDefinitionRow,
  AutomationUpdateRulesEngineDefinitionRowByIdInput,
  AutomationUpdateRulesEngineDefinitionRowsInput,
} from '@api/graphql.js';
import { automationRulesEngineDefinitionRowTable } from '@app/automation/rules-engine-definition-row/infrastructure/drizzle/automation-drizzle-rules-engine-definition-row.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class AutomationDrizzleRulesEngineDefinitionRowRepository extends DrizzleCatalystRepository<
  typeof automationRulesEngineDefinitionRowTable.$inferSelect,
  AutomationRulesEngineDefinitionRow,
  AutomationCreateRulesEngineDefinitionRowInput,
  AutomationUpdateRulesEngineDefinitionRowByIdInput,
  AutomationUpdateRulesEngineDefinitionRowsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = automationRulesEngineDefinitionRowTable;
    this.queryKey = 'automationRulesEngineDefinitionRow';
    this.aggregateName = 'AutomationRulesEngineDefinitionRow';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
