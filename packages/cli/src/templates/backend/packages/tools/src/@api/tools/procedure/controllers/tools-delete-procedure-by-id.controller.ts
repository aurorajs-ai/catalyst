/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/procedure.module.yaml
 */
import { ToolsProcedureDto } from '@api/tools/procedure/index.js';
import { ToolsDeleteProcedureByIdHandler } from '@app/tools/procedure/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] procedure')
@Controller('tools/procedure/delete')
@Auth('tools.procedure.delete')
export class ToolsDeleteProcedureByIdController {
  constructor(private readonly handler: ToolsDeleteProcedureByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete procedure by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: ToolsProcedureDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
