/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/permission.module.yaml
 */
import { IamPermission } from '@api/graphql.js';
import { IamDrizzlePermissionRepository } from '@app/iam/permission/infrastructure/drizzle/iam-drizzle-permission.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamFindPermissionByIdService {
  constructor(private readonly repository: IamDrizzlePermissionRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamPermission> {
    const permission = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return permission;
  }
}
