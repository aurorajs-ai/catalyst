/**
 * @aurora-catalyst-generated
 * @source cliter/iam/bounded-context.aurora.yaml
 */
import { IamDrizzleBoundedContextRepository } from '@app/iam/bounded-context/infrastructure/drizzle/iam-drizzle-bounded-context.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamDeleteBoundedContextsService {
  constructor(private readonly repository: IamDrizzleBoundedContextRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const boundedContexts = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (boundedContexts.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
