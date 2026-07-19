/**
 * @aurora-catalyst-generated
 * @source cliter/tools
 */
import { boundedContexts, keyValues, permissions } from '@app/tools/tools.seed';
import {
  IAM_BOUNDED_CONTEXT_SEEDER,
  type IIamBoundedContextSeeder,
} from '@bridges/iam/bounded-context/ports';
import { IAM_PERMISSION_SEEDER, type IIamPermissionSeeder } from '@bridges/iam/permission/ports';
import { TOOLS_KEY_VALUE_SEEDER, type IToolsKeyValueSeeder } from '@bridges/tools/key-value/ports';
import { Inject, Injectable, OnApplicationBootstrap } from '@nestjs/common';

@Injectable()
export class ToolsSeeder implements OnApplicationBootstrap {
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

    // #region customizations — curated custom-field entity catalog (design.md
    // D5, remodel-custom-field-group-association). `value` excluded from
    // conflictUpdateFields so an operator's runtime edits to the catalog
    // survive reboots — only key/type/description are re-synced.
    void this.keyValueSeeder.seedAll(keyValues, {
      conflictTarget: ['id'],
      conflictUpdateFields: ['key', 'type', 'description'],
    });
    // #endregion
  }
}
