/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/procedure.module.yaml
 */
import { ToolsProcedureDto } from '@api/tools/procedure/index.js';
import { ToolsFindProcedureHandler } from '@app/tools/procedure/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] procedure')
@Controller('tools/procedure/find')
@Auth('tools.procedure.get')
export class ToolsFindProcedureController {
  constructor(private readonly handler: ToolsFindProcedureHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find procedure according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: ToolsProcedureDto,
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
