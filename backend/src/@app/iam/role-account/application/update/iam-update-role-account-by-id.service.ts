/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role-account.aurora.yaml
 */
import { IamUpdateRoleAccountByIdInput } from '@api/graphql';
import { IamSequelizeRoleAccountRepository } from '@app/iam/role-account';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamUpdateRoleAccountByIdService {
  constructor(private readonly repository: IamSequelizeRoleAccountRepository) {}

  async main(
    payload: IamUpdateRoleAccountByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    // update by id
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
