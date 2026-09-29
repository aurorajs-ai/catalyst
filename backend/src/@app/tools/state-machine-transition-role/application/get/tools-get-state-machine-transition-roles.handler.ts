/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition-role.aurora.yaml
 */
import { ToolsStateMachineTransitionRole } from '@api/graphql.js';
import { ToolsGetStateMachineTransitionRolesService } from '@app/tools/state-machine-transition-role/application/get/tools-get-state-machine-transition-roles.service.js';
import { ToolsStateMachineTransitionRoleFieldSchema } from '@app/tools/state-machine-transition-role/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsGetStateMachineTransitionRolesHandler {
  constructor(private readonly getService: ToolsGetStateMachineTransitionRolesService) {}

  @Format(ToolsStateMachineTransitionRoleFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsStateMachineTransitionRole[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
