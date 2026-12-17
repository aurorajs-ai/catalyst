/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-cell.module.yaml
 */
import {
  AutomationCreateRulesEngineDefinitionCellInput,
  AutomationRulesEngineDefinitionCell,
  AutomationUpdateRulesEngineDefinitionCellByIdInput,
  AutomationUpdateRulesEngineDefinitionCellsInput,
} from '@api/graphql.js';
import { automationRulesEngineDefinitionCellTable } from '@app/automation/rules-engine-definition-cell/infrastructure/drizzle/automation-drizzle-rules-engine-definition-cell.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class AutomationDrizzleRulesEngineDefinitionCellRepository extends DrizzleCatalystRepository<
  typeof automationRulesEngineDefinitionCellTable.$inferSelect,
  AutomationRulesEngineDefinitionCell,
  AutomationCreateRulesEngineDefinitionCellInput,
  AutomationUpdateRulesEngineDefinitionCellByIdInput,
  AutomationUpdateRulesEngineDefinitionCellsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = automationRulesEngineDefinitionCellTable;
    this.queryKey = 'automationRulesEngineDefinitionCell';
    this.aggregateName = 'AutomationRulesEngineDefinitionCell';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
