/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-operator.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { AutomationPaginateRulesEngineOperatorsService } from '@app/automation/rules-engine-operator/application/paginate/automation-paginate-rules-engine-operators.service.js';
import { AutomationRulesEngineOperatorFieldSchema } from '@app/automation/rules-engine-operator/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationPaginateRulesEngineOperatorsHandler {
  constructor(private readonly paginateService: AutomationPaginateRulesEngineOperatorsService) {}

  @Format(AutomationRulesEngineOperatorFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
