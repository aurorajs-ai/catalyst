/**
 * @aurora-catalyst-generated
 * @source cliter/biller
 */
import { boundedContexts, keyValues, permissions } from '@app/biller/biller.seed';
import {
  IAM_BOUNDED_CONTEXT_SEEDER,
  type IIamBoundedContextSeeder,
} from '@bridges/iam/bounded-context/ports';
import { IAM_PERMISSION_SEEDER, type IIamPermissionSeeder } from '@bridges/iam/permission/ports';
import { TOOLS_KEY_VALUE_SEEDER, type IToolsKeyValueSeeder } from '@bridges/tools/key-value/ports';
import { Inject, Injectable, OnApplicationBootstrap } from '@nestjs/common';

@Injectable()
export class BillerSeeder implements OnApplicationBootstrap {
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

    // manually maintained, re-apply after regen (design D12) — never 'value' in
    // conflictUpdateFields: that is what keeps an operator-set value safe across reboots.
    void this.keyValueSeeder.seedAll(keyValues, {
      conflictTarget: ['id'],
      conflictUpdateFields: ['key', 'type', 'description'],
    });
  }
}
