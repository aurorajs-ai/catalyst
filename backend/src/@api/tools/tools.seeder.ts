/**
 * @aurora-catalyst-generated
 * @source cliter/tools
 */
import { boundedContexts, permissions } from '@app/tools/tools.seed';
import {
  IAM_BOUNDED_CONTEXT_SEEDER,
  type IIamBoundedContextSeeder,
} from '@bridges/iam/bounded-context/ports';
import { IAM_PERMISSION_SEEDER, type IIamPermissionSeeder } from '@bridges/iam/permission/ports';
import { Inject, Injectable, OnApplicationBootstrap } from '@nestjs/common';

@Injectable()
export class ToolsSeeder implements OnApplicationBootstrap {
  constructor(
    @Inject(IAM_BOUNDED_CONTEXT_SEEDER)
    private readonly boundedContextSeeder: IIamBoundedContextSeeder,
    @Inject(IAM_PERMISSION_SEEDER)
    private readonly permissionSeeder: IIamPermissionSeeder,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    // Drizzle upsert (F1 executeUpsert): conflictTarget names the natural-key
    // column(s). conflictUpdateFields restricts the ON CONFLICT DO UPDATE SET
    // payload to this explicit allowlist — the same restricted-field-set
    // behaviour the legacy seeder used to declare. Without it, F1 defaults to
    // writing every column but createdAt/the conflict target on every
    // re-seed, which is broader than the incumbent behaviour (e.g. it would
    // let a re-seed silently rewrite fields a human is expected to own after
    // the initial seed).
    await this.boundedContextSeeder.seedAll(boundedContexts, {
      conflictTarget: ['root'],
      conflictUpdateFields: ['name', 'sort', 'isActive'],
    });

    void this.permissionSeeder.seedAll(permissions, {
      conflictTarget: ['name'],
      conflictUpdateFields: ['boundedContextId'],
    });
  }
}
