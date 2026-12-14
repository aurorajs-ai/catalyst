/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-decision.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { AutomationPaginateRulesEngineDecisionsService } from '@app/automation/rules-engine-decision/application/paginate/automation-paginate-rules-engine-decisions.service.js';
import { AutomationRulesEngineDecisionFieldSchema } from '@app/automation/rules-engine-decision/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationPaginateRulesEngineDecisionsHandler {
  constructor(private readonly paginateService: AutomationPaginateRulesEngineDecisionsService) {}

  @Format(AutomationRulesEngineDecisionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
