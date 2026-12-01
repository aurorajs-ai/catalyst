import { ToolsCreateTableViewInput } from '@api/graphql.js';
import { ToolsDrizzleTableViewRepository } from '@app/tools/table-view/infrastructure/drizzle/tools-drizzle-table-view.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

/** Persists a view the handler already validated and built from the token. */
@Injectable()
export class ToolsCreateOwnTableViewService {
  constructor(private readonly repository: ToolsDrizzleTableViewRepository) {}

  async main(view: ToolsCreateTableViewInput, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.create(view, { createOptions: handlerMeta?.repositoryOptions });
  }
}
