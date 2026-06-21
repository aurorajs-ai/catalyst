/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant.aurora.yaml
 */
import { IamUpdateTenantByIdInput } from '@api/graphql';
import { IamSequelizeTenantRepository } from '@app/iam/tenant';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamUpdateTenantByIdService {
  constructor(private readonly repository: IamSequelizeTenantRepository) {}

  async main(
    payload: IamUpdateTenantByIdInput,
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
