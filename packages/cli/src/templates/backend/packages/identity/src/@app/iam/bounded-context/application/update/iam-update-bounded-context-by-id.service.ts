/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/bounded-context.module.yaml
 */
import { IamUpdateBoundedContextByIdInput } from '@api/graphql.js';
import { IamDrizzleBoundedContextRepository } from '@app/iam/bounded-context/infrastructure/drizzle/iam-drizzle-bounded-context.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamUpdateBoundedContextByIdService {
  constructor(private readonly repository: IamDrizzleBoundedContextRepository) {}

  async main(
    payload: IamUpdateBoundedContextByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
