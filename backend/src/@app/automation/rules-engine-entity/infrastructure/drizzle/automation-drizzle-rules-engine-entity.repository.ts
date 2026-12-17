/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-entity.module.yaml
 */
import {
  AutomationCreateRulesEngineEntityInput,
  AutomationRulesEngineEntity,
  AutomationUpdateRulesEngineEntitiesInput,
  AutomationUpdateRulesEngineEntityByIdInput,
} from '@api/graphql.js';
import { automationRulesEngineEntityTable } from '@app/automation/rules-engine-entity/infrastructure/drizzle/automation-drizzle-rules-engine-entity.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class AutomationDrizzleRulesEngineEntityRepository extends DrizzleCatalystRepository<
  typeof automationRulesEngineEntityTable.$inferSelect,
  AutomationRulesEngineEntity,
  AutomationCreateRulesEngineEntityInput,
  AutomationUpdateRulesEngineEntityByIdInput,
  AutomationUpdateRulesEngineEntitiesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = automationRulesEngineEntityTable;
    this.queryKey = 'automationRulesEngineEntity';
    this.aggregateName = 'AutomationRulesEngineEntity';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
