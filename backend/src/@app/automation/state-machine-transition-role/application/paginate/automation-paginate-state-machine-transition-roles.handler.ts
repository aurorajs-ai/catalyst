/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition-role.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { AutomationPaginateStateMachineTransitionRolesService } from '@app/automation/state-machine-transition-role/application/paginate/automation-paginate-state-machine-transition-roles.service.js';
import { AutomationStateMachineTransitionRoleFieldSchema } from '@app/automation/state-machine-transition-role/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationPaginateStateMachineTransitionRolesHandler {
  constructor(
    private readonly paginateService: AutomationPaginateStateMachineTransitionRolesService,
  ) {}

  @Format(AutomationStateMachineTransitionRoleFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
