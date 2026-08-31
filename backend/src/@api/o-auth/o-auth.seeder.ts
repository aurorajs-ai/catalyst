/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth
 */
import { boundedContexts, keyValues, permissions } from '@app/o-auth/o-auth.seed';
import {
  IAM_BOUNDED_CONTEXT_SEEDER,
  type IIamBoundedContextSeeder,
} from '@bridges/iam/bounded-context/ports';
import { IAM_PERMISSION_SEEDER, type IIamPermissionSeeder } from '@bridges/iam/permission/ports';
import { TOOLS_KEY_VALUE_SEEDER, type IToolsKeyValueSeeder } from '@bridges/tools/key-value/ports';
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
      conflictUpdateFields: ['name', 'sort', 'isActive'],
      conflictTarget: ['root'],
    });

    void this.permissionSeeder.seedAll(permissions, {
      conflictUpdateFields: ['boundedContextId'],
      conflictTarget: ['name'],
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
