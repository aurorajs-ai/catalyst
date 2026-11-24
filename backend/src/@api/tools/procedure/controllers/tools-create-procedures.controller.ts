/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/procedure.module.yaml
 */
import { ToolsCreateProcedureDto, ToolsProcedureDto } from '@api/tools/procedure/index.js';
import { ToolsCreateProceduresHandler } from '@app/tools/procedure/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] procedure')
@Controller('tools/procedures/create')
@Auth('tools.procedure.create')
export class ToolsCreateProceduresController {
  constructor(private readonly handler: ToolsCreateProceduresHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create procedures in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [ToolsProcedureDto],
  })
  @ApiBody({ type: [ToolsCreateProcedureDto] })
  async main(@Body() payload: ToolsCreateProcedureDto[], @Timezone() timezone?: string) {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
