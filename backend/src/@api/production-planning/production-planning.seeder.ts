// ignored file
/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning
 */
import { ProductionPlanningCreateProcessesHandler } from '@app/production-planning/process/index.js';
import {
  boundedContexts,
  keyValues,
  permissions,
  processes,
} from '@app/production-planning/production-planning.seed.js';
import {
  IAM_BOUNDED_CONTEXT_SEEDER,
  type IIamBoundedContextSeeder,
} from '@bridges/iam/bounded-context/ports/index.js';
import {
  IAM_PERMISSION_SEEDER,
  type IIamPermissionSeeder,
} from '@bridges/iam/permission/ports/index.js';
import {
  TOOLS_KEY_VALUE_SEEDER,
  type IToolsKeyValueSeeder,
} from '@bridges/tools/key-value/ports/index.js';
import { Inject, Injectable, OnApplicationBootstrap } from '@nestjs/common';

@Injectable()
export class ProductionPlanningSeeder implements OnApplicationBootstrap {
  constructor(
    @Inject(IAM_BOUNDED_CONTEXT_SEEDER)
    private readonly boundedContextSeeder: IIamBoundedContextSeeder,
    @Inject(IAM_PERMISSION_SEEDER)
    private readonly permissionSeeder: IIamPermissionSeeder,
    // #region AI customizations
    @Inject(TOOLS_KEY_VALUE_SEEDER)
    private readonly keyValueSeeder: IToolsKeyValueSeeder,
    private readonly createProcessesHandler: ProductionPlanningCreateProcessesHandler,
    // #endregion
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.boundedContextSeeder.seedAll(boundedContexts, {
      conflictTarget: ['root'],
      conflictUpdateFields: ['name', 'sort', 'isActive'],
    });

    void this.permissionSeeder.seedAll(permissions, {
      conflictTarget: ['name'],
      conflictUpdateFields: ['boundedContextId'],
    });

    void this.keyValueSeeder.seedAll(keyValues, {
      conflictTarget: ['id'],
      conflictUpdateFields: ['key', 'type', 'description'],
    });

    // #region AI customizations
    void this.createProcessesHandler.main(processes, {
      repositoryOptions: {
        conflictTarget: ['id'],
        conflictUpdateFields: ['name', 'isWeightRequired', 'isEquipmentRequired'],
      },
    });
    // #endregion
  }
}
