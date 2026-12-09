/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax.module.yaml
 */
import { FiscalTaxDto, FiscalUpdateTaxesDto } from '@api/fiscal/tax/index.js';
import { FiscalUpdateTaxesHandler } from '@app/fiscal/tax/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fiscal] tax')
@Controller('fiscal/taxes/update')
@Auth('fiscal.tax.update')
export class FiscalUpdateTaxesController {
  constructor(private readonly handler: FiscalUpdateTaxesHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update taxes' })
  @ApiOkResponse({ description: 'The record has been successfully updated.', type: FiscalTaxDto })
  async main(
    @Body('payload') payload: FiscalUpdateTaxesDto,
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
