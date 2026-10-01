/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code-mailbox.aurora.yaml
 */
import { Pagination } from '@api/graphql.js';
import { AutomationPaginateRulesEngineDestinationCodeMailboxesService } from '@app/automation/rules-engine-destination-code-mailbox/application/paginate/automation-paginate-rules-engine-destination-code-mailboxes.service.js';
import { AutomationRulesEngineDestinationCodeMailboxFieldSchema } from '@app/automation/rules-engine-destination-code-mailbox/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationPaginateRulesEngineDestinationCodeMailboxesHandler {
  constructor(
    private readonly paginateService: AutomationPaginateRulesEngineDestinationCodeMailboxesService,
  ) {}

  @Format(AutomationRulesEngineDestinationCodeMailboxFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
