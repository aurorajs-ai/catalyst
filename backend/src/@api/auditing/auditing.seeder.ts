import { keyValues } from '@app/auditing/auditing.seed.js';
import { WithSystemContext } from '@aurorajs.dev/core-back';
import {
  TOOLS_KEY_VALUE_SEEDER,
  type IToolsKeyValueSeeder,
} from '@bridges/tools/key-value/ports/index.js';
import { Inject, Injectable, OnApplicationBootstrap } from '@nestjs/common';

@Injectable()
export class AuditingSeeder implements OnApplicationBootstrap {
  constructor(
    @Inject(TOOLS_KEY_VALUE_SEEDER)
    private readonly keyValueSeeder: IToolsKeyValueSeeder,
  ) {}

  @WithSystemContext('auditing.seeder')
  async onApplicationBootstrap(): Promise<void> {
    // Never 'value' in the update fields: a retention an operator set must survive every boot
    // (same convention as IamSeeder). Awaited so a failed seed surfaces at boot.
    await this.keyValueSeeder.seedAll(keyValues, {
      conflictTarget: ['id'],
      conflictUpdateFields: ['key', 'type', 'description'],
    });
  }
}
