/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role.aurora.yaml
 */
import { IamUpdateRolesInput } from '@api/graphql';
import { IamDrizzleRoleRepository } from '@app/iam/role/infrastructure/drizzle/iam-drizzle-role.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamUpdateRolesService {
  constructor(private readonly repository: IamDrizzleRoleRepository) {}

  async main(
    payload: IamUpdateRolesInput,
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
