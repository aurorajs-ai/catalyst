/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission-role.aurora.yaml
 */
import { IamUpdatePermissionsRolesInput } from '@api/graphql.js';
import { IamDrizzlePermissionRoleRepository } from '@app/iam/permission-role/infrastructure/drizzle/iam-drizzle-permission-role.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamUpdatePermissionsRolesService {
  constructor(private readonly repository: IamDrizzlePermissionRoleRepository) {}

  async main(
    payload: IamUpdatePermissionsRolesInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.update(payload, {
      queryStatement,
      constraint,
      handlerMeta,
      updateOptions: handlerMeta?.repositoryOptions,
    });
  }
}
