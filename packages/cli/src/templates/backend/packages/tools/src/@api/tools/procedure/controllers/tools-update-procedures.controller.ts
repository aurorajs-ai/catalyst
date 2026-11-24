/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/procedure.module.yaml
 */
import { ToolsProcedureDto, ToolsUpdateProceduresDto } from '@api/tools/procedure/index.js';
import { ToolsUpdateProceduresHandler } from '@app/tools/procedure/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] procedure')
@Controller('tools/procedures/update')
@Auth('tools.procedure.update')
export class ToolsUpdateProceduresController {
  constructor(private readonly handler: ToolsUpdateProceduresHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update procedures' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: ToolsProcedureDto,
  })
  async main(
    @Body('payload') payload: ToolsUpdateProceduresDto,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
    });
  }
}
