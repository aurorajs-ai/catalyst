/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing/data-change.module.yaml
 */
import { AuditingDataChangeDto } from '@api/auditing/data-change/index.js';
import { AuditingFindDataChangeByIdHandler } from '@app/auditing/data-change/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[auditing] data-change')
@Controller('auditing/data-change/find')
@Auth('auditing.dataChange.get')
export class AuditingFindDataChangeByIdController {
  constructor(private readonly handler: AuditingFindDataChangeByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find data-change by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: AuditingDataChangeDto,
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
