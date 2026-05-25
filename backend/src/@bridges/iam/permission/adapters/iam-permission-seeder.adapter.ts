import { IamCreatePermissionsHandler } from '@app/iam/permission';
import type {
  IIamPermissionSeeder,
  PermissionSeed,
  PermissionSeedingOptions,
} from '@bridges/o-auth/seeding/ports';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamPermissionSeederAdapter implements IIamPermissionSeeder {
  constructor(private readonly handler: IamCreatePermissionsHandler) {}

  async seedAll(items: PermissionSeed[], options: PermissionSeedingOptions): Promise<void> {
    await this.handler.main(items, {
      timezone: process.env.TZ,
      repositoryOptions: {
        updateOnDuplicate: options.updateOnDuplicate,
        conflictAttributes: options.conflictAttributes,
      },
    });
  }
}
