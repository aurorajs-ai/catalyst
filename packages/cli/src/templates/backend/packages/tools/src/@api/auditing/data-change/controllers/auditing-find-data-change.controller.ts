/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing/data-change.module.yaml
 */
import { AuditingDataChangeDto } from '@api/auditing/data-change/index.js';
import { AuditingFindDataChangeHandler } from '@app/auditing/data-change/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[auditing] data-change')
@Controller('auditing/data-change/find')
@Auth('auditing.dataChange.get')
export class AuditingFindDataChangeController {
  constructor(private readonly handler: AuditingFindDataChangeHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find data-change according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: AuditingDataChangeDto,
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
