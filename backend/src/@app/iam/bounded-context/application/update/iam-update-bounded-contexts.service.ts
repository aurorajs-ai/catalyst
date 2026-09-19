/**
 * @aurora-catalyst-generated
 * @source cliter/iam/bounded-context.aurora.yaml
 */
import { IamUpdateBoundedContextsInput } from '@api/graphql.js';
import { IamDrizzleBoundedContextRepository } from '@app/iam/bounded-context/infrastructure/drizzle/iam-drizzle-bounded-context.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamUpdateBoundedContextsService {
  constructor(private readonly repository: IamDrizzleBoundedContextRepository) {}

  async main(
    payload: IamUpdateBoundedContextsInput,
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
