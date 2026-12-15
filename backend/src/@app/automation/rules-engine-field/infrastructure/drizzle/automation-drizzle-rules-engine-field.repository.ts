/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-field.module.yaml
 */
import {
  AutomationCreateRulesEngineFieldInput,
  AutomationRulesEngineField,
  AutomationUpdateRulesEngineFieldByIdInput,
  AutomationUpdateRulesEngineFieldsInput,
} from '@api/graphql.js';
import { automationRulesEngineFieldTable } from '@app/automation/rules-engine-field/infrastructure/drizzle/automation-drizzle-rules-engine-field.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class AutomationDrizzleRulesEngineFieldRepository extends DrizzleCatalystRepository<
  typeof automationRulesEngineFieldTable.$inferSelect,
  AutomationRulesEngineField,
  AutomationCreateRulesEngineFieldInput,
  AutomationUpdateRulesEngineFieldByIdInput,
  AutomationUpdateRulesEngineFieldsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = automationRulesEngineFieldTable;
    this.queryKey = 'automationRulesEngineField';
    this.aggregateName = 'AutomationRulesEngineField';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
