/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code.aurora.yaml
 */
import { Pagination } from '@api/graphql.js';
import { AutomationPaginateRulesEngineDestinationCodesService } from '@app/automation/rules-engine-destination-code/application/paginate/automation-paginate-rules-engine-destination-codes.service.js';
import { AutomationRulesEngineDestinationCodeFieldSchema } from '@app/automation/rules-engine-destination-code/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationPaginateRulesEngineDestinationCodesHandler {
  constructor(
    private readonly paginateService: AutomationPaginateRulesEngineDestinationCodesService,
  ) {}

  @Format(AutomationRulesEngineDestinationCodeFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
