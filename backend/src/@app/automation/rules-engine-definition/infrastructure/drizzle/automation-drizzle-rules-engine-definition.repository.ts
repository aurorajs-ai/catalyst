/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition.module.yaml
 */
import {
  AutomationCreateRulesEngineDefinitionInput,
  AutomationRulesEngineDefinition,
  AutomationUpdateRulesEngineDefinitionByIdInput,
  AutomationUpdateRulesEngineDefinitionsInput,
} from '@api/graphql.js';
import { automationRulesEngineDefinitionTable } from '@app/automation/rules-engine-definition/infrastructure/drizzle/automation-drizzle-rules-engine-definition.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class AutomationDrizzleRulesEngineDefinitionRepository extends DrizzleCatalystRepository<
  typeof automationRulesEngineDefinitionTable.$inferSelect,
  AutomationRulesEngineDefinition,
  AutomationCreateRulesEngineDefinitionInput,
  AutomationUpdateRulesEngineDefinitionByIdInput,
  AutomationUpdateRulesEngineDefinitionsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = automationRulesEngineDefinitionTable;
    this.queryKey = 'automationRulesEngineDefinition';
    this.aggregateName = 'AutomationRulesEngineDefinition';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
