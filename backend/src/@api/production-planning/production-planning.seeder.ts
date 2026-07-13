/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning
 */
import { ProductionPlanningCreateProcessesHandler } from '@app/production-planning/process';
import {
  boundedContexts,
  keyValues,
  permissions,
  processes,
} from '@app/production-planning/production-planning.seed';
import {
  IAM_BOUNDED_CONTEXT_SEEDER,
  type IIamBoundedContextSeeder,
} from '@bridges/iam/bounded-context/ports';
import { IAM_PERMISSION_SEEDER, type IIamPermissionSeeder } from '@bridges/iam/permission/ports';
import { TOOLS_KEY_VALUE_SEEDER, type IToolsKeyValueSeeder } from '@bridges/tools/key-value/ports';
import { Inject, Injectable, OnApplicationBootstrap } from '@nestjs/common';

@Injectable()
export class ProductionPlanningSeeder implements OnApplicationBootstrap {
  constructor(
    @Inject(IAM_BOUNDED_CONTEXT_SEEDER)
    private readonly boundedContextSeeder: IIamBoundedContextSeeder,
    @Inject(IAM_PERMISSION_SEEDER)
    private readonly permissionSeeder: IIamPermissionSeeder,
    @Inject(TOOLS_KEY_VALUE_SEEDER)
    private readonly keyValueSeeder: IToolsKeyValueSeeder,
    // #region AI customizations — fixed-id catalog rows are seeded via the aggregate's own
    // generated bulk-create handler (D3): `shared/process.ts` references these exact ids.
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

    // #region AI customizations — D3: 11 processes with fixed ids consumed by shared/process.ts
    void this.createProcessesHandler.main(processes, {
      repositoryOptions: {
        conflictTarget: ['id'],
        conflictUpdateFields: ['name', 'isWeightRequired', 'isEquipmentRequired'],
      },
    });
    // #endregion
  }
}
