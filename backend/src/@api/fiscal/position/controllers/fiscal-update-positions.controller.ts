/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/position.module.yaml
 */
import { FiscalPositionDto, FiscalUpdatePositionsDto } from '@api/fiscal/position/index.js';
import { FiscalUpdatePositionsHandler } from '@app/fiscal/position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fiscal] position')
@Controller('fiscal/positions/update')
@Auth('fiscal.position.update')
export class FiscalUpdatePositionsController {
  constructor(private readonly handler: FiscalUpdatePositionsHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update positions' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: FiscalPositionDto,
  })
  async main(
    @Body('payload') payload: FiscalUpdatePositionsDto,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
