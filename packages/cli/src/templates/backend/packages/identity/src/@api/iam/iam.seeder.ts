import { keyValues } from '@app/iam/iam.seed.js';
import { WithSystemContext } from '@aurorajs.dev/core-back';
import {
  TOOLS_KEY_VALUE_SEEDER,
  type IToolsKeyValueSeeder,
} from '@bridges/tools/key-value/ports/index.js';
import { Inject, Injectable, OnApplicationBootstrap } from '@nestjs/common';

@Injectable()
export class IamSeeder implements OnApplicationBootstrap {
  constructor(
    @Inject(TOOLS_KEY_VALUE_SEEDER)
    private readonly keyValueSeeder: IToolsKeyValueSeeder,
  ) {}

  @WithSystemContext('iam.seeder')
  async onApplicationBootstrap(): Promise<void> {
    // Never 'value' in the update fields: the forced-policy key an operator has set must survive
    // every boot (same convention as OAuthSeeder).
    await this.keyValueSeeder.seedAll(keyValues, {
      conflictTarget: ['id'],
      conflictUpdateFields: ['key', 'type', 'description'],
    });
  }
}
