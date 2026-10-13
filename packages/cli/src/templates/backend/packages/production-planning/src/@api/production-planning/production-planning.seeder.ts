// ignored file
import { ProductionPlanningCreateProcessesHandler } from '@app/production-planning/process/index.js';
import { keyValues, processes } from '@app/production-planning/production-planning.seed.js';
import {
  TOOLS_KEY_VALUE_SEEDER,
  type IToolsKeyValueSeeder,
} from '@bridges/tools/key-value/ports/index.js';
import { Inject, Injectable, OnApplicationBootstrap } from '@nestjs/common';

@Injectable()
export class ProductionPlanningSeeder implements OnApplicationBootstrap {
  constructor(
    // #region AI customizations
    @Inject(TOOLS_KEY_VALUE_SEEDER)
    private readonly keyValueSeeder: IToolsKeyValueSeeder,
    private readonly createProcessesHandler: ProductionPlanningCreateProcessesHandler,
    // #endregion
  ) {}

  async onApplicationBootstrap(): Promise<void> {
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
