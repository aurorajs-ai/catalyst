/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/position.module.yaml
 */
import { FiscalPositionDto, FiscalUpdatePositionByIdDto } from '@api/fiscal/position/index.js';
import { FiscalUpdatePositionByIdHandler } from '@app/fiscal/position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fiscal] position')
@Controller('fiscal/position/update')
@Auth('fiscal.position.update')
export class FiscalUpdatePositionByIdController {
  constructor(private readonly handler: FiscalUpdatePositionByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update position by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: FiscalPositionDto,
  })
  async main(
    @Body() payload: FiscalUpdatePositionByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
