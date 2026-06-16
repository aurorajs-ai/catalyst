/**
 * @aurora-catalyst-generated
 * @source cliter/iam/bounded-context.aurora.yaml
 */
import { IamUpdateBoundedContextByIdInput } from '@api/graphql';
import { IamSequelizeBoundedContextRepository } from '@app/iam/bounded-context';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamUpdateBoundedContextByIdService {
  constructor(private readonly repository: IamSequelizeBoundedContextRepository) {}

  async main(
    payload: IamUpdateBoundedContextByIdInput,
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
