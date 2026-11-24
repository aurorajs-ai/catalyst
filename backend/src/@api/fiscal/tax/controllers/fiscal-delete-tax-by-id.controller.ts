/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax.module.yaml
 */
import { FiscalTaxDto } from '@api/fiscal/tax/index.js';
import { FiscalDeleteTaxByIdHandler } from '@app/fiscal/tax/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fiscal] tax')
@Controller('fiscal/tax/delete')
@Auth('fiscal.tax.delete')
export class FiscalDeleteTaxByIdController {
  constructor(private readonly handler: FiscalDeleteTaxByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete tax by id' })
  @ApiOkResponse({ description: 'The record has been deleted successfully.', type: FiscalTaxDto })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
