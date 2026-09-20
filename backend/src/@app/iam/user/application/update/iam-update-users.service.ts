/**
 * @aurora-catalyst-generated
 * @source cliter/iam/user.aurora.yaml
 */
import { IamUpdateUsersInput } from '@api/graphql.js';
import { IamDrizzleUserRepository } from '@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamUpdateUsersService {
  constructor(private readonly repository: IamDrizzleUserRepository) {}

  async main(
    payload: IamUpdateUsersInput,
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
