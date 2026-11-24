/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/position.module.yaml
 */
import { FiscalPositionDto } from '@api/fiscal/position/index.js';
import { FiscalDeletePositionsHandler } from '@app/fiscal/position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[fiscal] position')
@Controller('fiscal/positions/delete')
@Auth('fiscal.position.delete')
export class FiscalDeletePositionsController {
  constructor(private readonly handler: FiscalDeletePositionsHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete positions in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [FiscalPositionDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
