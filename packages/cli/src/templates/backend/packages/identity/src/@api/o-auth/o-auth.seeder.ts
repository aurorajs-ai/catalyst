import { keyValues } from '@app/o-auth/o-auth.seed.js';
import { WithSystemContext } from '@aurorajs.dev/core-back';
import {
  TOOLS_KEY_VALUE_SEEDER,
  type IToolsKeyValueSeeder,
} from '@bridges/tools/key-value/ports/index.js';
import { Inject, Injectable, OnApplicationBootstrap } from '@nestjs/common';

@Injectable()
export class OAuthSeeder implements OnApplicationBootstrap {
  constructor(
    @Inject(TOOLS_KEY_VALUE_SEEDER)
    private readonly keyValueSeeder: IToolsKeyValueSeeder,
  ) {}

  @WithSystemContext('o-auth.seeder')
  async onApplicationBootstrap(): Promise<void> {
    // F2 (security review, gate 12.2): seeds the impersonation deny-list config key so it exists
    // from boot for operators to discover/override — never 'value', so an operator-set override
    // survives every future boot (same idempotent-upsert convention as BusinessPartnerPortalSeeder).
    void this.keyValueSeeder.seedAll(keyValues, {
      conflictTarget: ['id'],
      conflictUpdateFields: ['key', 'type', 'description'],
    });
  }
}
