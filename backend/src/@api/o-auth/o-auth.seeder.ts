/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth
 */
import { boundedContexts, keyValues, permissions } from '@app/o-auth/o-auth.seed.js';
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
export class OAuthSeeder implements OnApplicationBootstrap {
  constructor(
    @Inject(IAM_BOUNDED_CONTEXT_SEEDER)
    private readonly boundedContextSeeder: IIamBoundedContextSeeder,
    @Inject(IAM_PERMISSION_SEEDER)
    private readonly permissionSeeder: IIamPermissionSeeder,
    @Inject(TOOLS_KEY_VALUE_SEEDER)
    private readonly keyValueSeeder: IToolsKeyValueSeeder,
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

    // F2 (security review, gate 12.2): seeds the impersonation deny-list config key so it exists
    // from boot for operators to discover/override — never 'value', so an operator-set override
    // survives every future boot (same idempotent-upsert convention as BusinessPartnerPortalSeeder).
    void this.keyValueSeeder.seedAll(keyValues, {
      conflictTarget: ['id'],
      conflictUpdateFields: ['key', 'type', 'description'],
    });
  }
}
