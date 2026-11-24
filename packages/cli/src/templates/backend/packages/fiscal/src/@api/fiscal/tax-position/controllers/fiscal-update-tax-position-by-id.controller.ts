/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-position.module.yaml
 */
import {
  FiscalTaxPositionDto,
  FiscalUpdateTaxPositionByIdDto,
} from '@api/fiscal/tax-position/index.js';
import { FiscalUpdateTaxPositionByIdHandler } from '@app/fiscal/tax-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fiscal] tax-position')
@Controller('fiscal/tax-position/update')
@Auth('fiscal.taxPosition.update')
export class FiscalUpdateTaxPositionByIdController {
  constructor(private readonly handler: FiscalUpdateTaxPositionByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update tax-position by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: FiscalTaxPositionDto,
  })
  async main(
    @Body() payload: FiscalUpdateTaxPositionByIdDto,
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
