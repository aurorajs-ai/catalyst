/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant-account.aurora.yaml
 */
import { IamSequelizeTenantAccountRepository } from '@app/iam/tenant-account';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamUpdateTenantAccountByIdService {
  constructor(private readonly repository: IamSequelizeTenantAccountRepository) {}

  async main(payload: any, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    // update by id
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
