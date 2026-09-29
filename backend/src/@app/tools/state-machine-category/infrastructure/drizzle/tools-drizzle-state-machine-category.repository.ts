/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-category.aurora.yaml
 */
import {
  ToolsCreateStateMachineCategoryInput,
  ToolsStateMachineCategory,
  ToolsUpdateStateMachineCategoriesInput,
  ToolsUpdateStateMachineCategoryByIdInput,
} from '@api/graphql.js';
import { toolsStateMachineCategoryTable } from '@app/tools/state-machine-category/infrastructure/drizzle/tools-drizzle-state-machine-category.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class ToolsDrizzleStateMachineCategoryRepository extends DrizzleCatalystRepository<
  typeof toolsStateMachineCategoryTable.$inferSelect,
  ToolsStateMachineCategory,
  ToolsCreateStateMachineCategoryInput,
  ToolsUpdateStateMachineCategoryByIdInput,
  ToolsUpdateStateMachineCategoriesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = toolsStateMachineCategoryTable;
    this.queryKey = 'toolsStateMachineCategory';
    this.aggregateName = 'ToolsStateMachineCategory';
  }
}
