/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal
 */
import {
  boundedContexts,
  permissions,
} from '@app/business-partner-portal/business-partner-portal.seed.js';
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
export class BusinessPartnerPortalSeeder implements OnApplicationBootstrap {
  constructor(
    @Inject(IAM_BOUNDED_CONTEXT_SEEDER)
    private readonly boundedContextSeeder: IIamBoundedContextSeeder,
    @Inject(IAM_PERMISSION_SEEDER)
    private readonly permissionSeeder: IIamPermissionSeeder,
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
  }
}
