import { ToolsDrizzleTableViewRepository } from '@app/tools/table-view/infrastructure/drizzle/tools-drizzle-table-view.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

/** Deletes a view only when it is inside the caller's constraint; otherwise a plain not-found. */
@Injectable()
export class ToolsDeleteOwnTableViewService {
  constructor(private readonly repository: ToolsDrizzleTableViewRepository) {}

  async main(id: string, constraint: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.deleteById(id, {
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
