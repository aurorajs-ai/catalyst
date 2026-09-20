/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission.aurora.yaml
 */
import { IamDrizzlePermissionRepository } from '@app/iam/permission/infrastructure/drizzle/iam-drizzle-permission.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamDeletePermissionsService {
  constructor(private readonly repository: IamDrizzlePermissionRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const permissions = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (permissions.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
