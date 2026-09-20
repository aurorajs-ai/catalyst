/**
 * QueueManagerSeeder — seeds the four tiered permissions at application bootstrap.
 * Mirrors the pattern of SapIntegrationSeeder (sap-integration.seeder.ts).
 */
import { boundedContexts, permissions } from '@app/queue-manager/queue-manager.seed.js';
import {
  IAM_BOUNDED_CONTEXT_SEEDER,
  type IIamBoundedContextSeeder,
} from '@bridges/iam/bounded-context/ports/index.js';
import {
  IAM_PERMISSION_SEEDER,
  type IIamPermissionSeeder,
} from '@bridges/iam/permission/ports/index.js';
import { Inject, Injectable, OnApplicationBootstrap } from '@nestjs/common';

@Injectable()
export class QueueManagerSeeder implements OnApplicationBootstrap {
  constructor(
    @Inject(IAM_BOUNDED_CONTEXT_SEEDER)
    private readonly boundedContextSeeder: IIamBoundedContextSeeder,
    @Inject(IAM_PERMISSION_SEEDER)
    private readonly permissionSeeder: IIamPermissionSeeder,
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
  }
}
