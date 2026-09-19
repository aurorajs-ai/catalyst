/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role.aurora.yaml
 */
import { IamCreateRoleInput } from '@api/graphql.js';
import { IamDrizzleRoleRepository } from '@app/iam/role/infrastructure/drizzle/iam-drizzle-role.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamCreateRolesService {
  constructor(private readonly repository: IamDrizzleRoleRepository) {}

  async main(payload: IamCreateRoleInput[], handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
