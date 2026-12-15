import { keyValues } from '@app/tools/tools.seed.js';
import { WithSystemContext } from '@aurorajs.dev/core-back';
import {
  TOOLS_KEY_VALUE_SEEDER,
  type IToolsKeyValueSeeder,
} from '@bridges/tools/key-value/ports/index.js';
import { Inject, Injectable, OnApplicationBootstrap } from '@nestjs/common';

@Injectable()
export class ToolsSeeder implements OnApplicationBootstrap {
  constructor(
    @Inject(TOOLS_KEY_VALUE_SEEDER)
    private readonly keyValueSeeder: IToolsKeyValueSeeder,
  ) {}

  @WithSystemContext('tools.seeder')
  async onApplicationBootstrap(): Promise<void> {
    // Never 'value' in the update fields: a value an administrator set for an assistant key must
    // survive every boot (same convention as OAuthSeeder and IamSeeder). Awaited so a failed seed
    // surfaces at boot instead of being dropped.
    await this.keyValueSeeder.seedAll(keyValues, {
      conflictTarget: ['id'],
      conflictUpdateFields: ['key', 'type', 'description'],
    });
  }
}
