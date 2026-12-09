/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-column.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { AutomationPaginateRulesEngineDefinitionColumnsService } from '@app/automation/rules-engine-definition-column/application/paginate/automation-paginate-rules-engine-definition-columns.service.js';
import { AutomationRulesEngineDefinitionColumnFieldSchema } from '@app/automation/rules-engine-definition-column/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationPaginateRulesEngineDefinitionColumnsHandler {
  constructor(
    private readonly paginateService: AutomationPaginateRulesEngineDefinitionColumnsService,
  ) {}

  @Format(AutomationRulesEngineDefinitionColumnFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
