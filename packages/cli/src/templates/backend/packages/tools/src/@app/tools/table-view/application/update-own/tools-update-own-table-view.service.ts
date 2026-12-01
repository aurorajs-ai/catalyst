import { ToolsUpdateTableViewByIdInput } from '@api/graphql.js';
import { ToolsDrizzleTableViewRepository } from '@app/tools/table-view/infrastructure/drizzle/tools-drizzle-table-view.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

/**
 * Writes the given columns of a view only when it is inside the caller's constraint. The
 * constraint goes into the repository's own find-first, so a view outside it fails with the same
 * not-found as a missing id and nothing leaks about its existence.
 */
@Injectable()
export class ToolsUpdateOwnTableViewService {
  constructor(private readonly repository: ToolsDrizzleTableViewRepository) {}

  async main(
    delta: ToolsUpdateTableViewByIdInput,
    constraint: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateById(delta, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
