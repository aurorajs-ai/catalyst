/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-position.module.yaml
 */
import {
  FiscalTaxPositionDto,
  FiscalUpdateTaxesPositionsDto,
} from '@api/fiscal/tax-position/index.js';
import { FiscalUpdateTaxesPositionsHandler } from '@app/fiscal/tax-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fiscal] tax-position')
@Controller('fiscal/taxes-positions/update')
@Auth('fiscal.taxPosition.update')
export class FiscalUpdateTaxesPositionsController {
  constructor(private readonly handler: FiscalUpdateTaxesPositionsHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update taxes-positions' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: FiscalTaxPositionDto,
  })
  async main(
    @Body('payload') payload: FiscalUpdateTaxesPositionsDto,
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
