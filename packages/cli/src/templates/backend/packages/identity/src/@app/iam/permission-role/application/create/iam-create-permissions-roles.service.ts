/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission-role.aurora.yaml
 */
import { IamCreatePermissionRoleInput } from '@api/graphql.js';
import { IamDrizzlePermissionRoleRepository } from '@app/iam/permission-role/infrastructure/drizzle/iam-drizzle-permission-role.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamCreatePermissionsRolesService {
  constructor(private readonly repository: IamDrizzlePermissionRoleRepository) {}

  async main(payload: IamCreatePermissionRoleInput[], handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
