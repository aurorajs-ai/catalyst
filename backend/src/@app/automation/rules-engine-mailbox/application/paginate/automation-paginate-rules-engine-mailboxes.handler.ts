/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-mailbox.aurora.yaml
 */
import { Pagination } from '@api/graphql.js';
import { AutomationPaginateRulesEngineMailboxesService } from '@app/automation/rules-engine-mailbox/application/paginate/automation-paginate-rules-engine-mailboxes.service.js';
import { AutomationRulesEngineMailboxFieldSchema } from '@app/automation/rules-engine-mailbox/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationPaginateRulesEngineMailboxesHandler {
  constructor(private readonly paginateService: AutomationPaginateRulesEngineMailboxesService) {}

  @Format(AutomationRulesEngineMailboxFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
