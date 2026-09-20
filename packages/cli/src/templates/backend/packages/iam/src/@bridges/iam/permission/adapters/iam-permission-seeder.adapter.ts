import { IamCreatePermissionsHandler } from '@app/iam/permission/index.js';
import type { RepositoryOptions, SeederPermission } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import type { IIamPermissionSeeder } from '../ports/index.js';

@Injectable()
export class IamPermissionSeederAdapter implements IIamPermissionSeeder {
  constructor(private readonly handler: IamCreatePermissionsHandler) {}

  async seedAll(items: SeederPermission[], options: RepositoryOptions): Promise<void> {
    await this.handler.main(items, {
      timezone: process.env.TZ,
      repositoryOptions: options,
    });
  }
}
