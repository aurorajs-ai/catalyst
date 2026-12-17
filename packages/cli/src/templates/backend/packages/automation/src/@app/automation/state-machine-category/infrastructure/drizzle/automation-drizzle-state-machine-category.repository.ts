/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-category.module.yaml
 */
import {
  AutomationCreateStateMachineCategoryInput,
  AutomationStateMachineCategory,
  AutomationUpdateStateMachineCategoriesInput,
  AutomationUpdateStateMachineCategoryByIdInput,
} from '@api/graphql.js';
import { automationStateMachineCategoryTable } from '@app/automation/state-machine-category/infrastructure/drizzle/automation-drizzle-state-machine-category.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class AutomationDrizzleStateMachineCategoryRepository extends DrizzleCatalystRepository<
  typeof automationStateMachineCategoryTable.$inferSelect,
  AutomationStateMachineCategory,
  AutomationCreateStateMachineCategoryInput,
  AutomationUpdateStateMachineCategoryByIdInput,
  AutomationUpdateStateMachineCategoriesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = automationStateMachineCategoryTable;
    this.queryKey = 'automationStateMachineCategory';
    this.aggregateName = 'AutomationStateMachineCategory';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
