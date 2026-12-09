/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax.module.yaml
 */
import { FiscalTaxDto, FiscalUpdateTaxByIdDto } from '@api/fiscal/tax/index.js';
import { FiscalUpdateTaxByIdHandler } from '@app/fiscal/tax/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fiscal] tax')
@Controller('fiscal/tax/update')
@Auth('fiscal.tax.update')
export class FiscalUpdateTaxByIdController {
  constructor(private readonly handler: FiscalUpdateTaxByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update tax by id' })
  @ApiOkResponse({ description: 'The record has been successfully updated.', type: FiscalTaxDto })
  async main(
    @Body() payload: FiscalUpdateTaxByIdDto,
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
