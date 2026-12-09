/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ToolsPaginateMailboxesService } from '@app/tools/mailbox/application/paginate/tools-paginate-mailboxes.service.js';
import { ToolsMailboxFieldSchema } from '@app/tools/mailbox/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsPaginateMailboxesHandler {
  constructor(private readonly paginateService: ToolsPaginateMailboxesService) {}

  @Format(ToolsMailboxFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
