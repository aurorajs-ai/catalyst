/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-column.module.yaml
 */
import {
  AutomationCreateRulesEngineDefinitionColumnInput,
  AutomationRulesEngineDefinitionColumn,
  AutomationUpdateRulesEngineDefinitionColumnByIdInput,
  AutomationUpdateRulesEngineDefinitionColumnsInput,
} from '@api/graphql.js';
import { automationRulesEngineDefinitionColumnTable } from '@app/automation/rules-engine-definition-column/infrastructure/drizzle/automation-drizzle-rules-engine-definition-column.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class AutomationDrizzleRulesEngineDefinitionColumnRepository extends DrizzleCatalystRepository<
  typeof automationRulesEngineDefinitionColumnTable.$inferSelect,
  AutomationRulesEngineDefinitionColumn,
  AutomationCreateRulesEngineDefinitionColumnInput,
  AutomationUpdateRulesEngineDefinitionColumnByIdInput,
  AutomationUpdateRulesEngineDefinitionColumnsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = automationRulesEngineDefinitionColumnTable;
    this.queryKey = 'automationRulesEngineDefinitionColumn';
    this.aggregateName = 'AutomationRulesEngineDefinitionColumn';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
