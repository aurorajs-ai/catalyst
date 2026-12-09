/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-group.module.yaml
 */
import { FiscalTaxGroupDto } from '@api/fiscal/tax-group/index.js';
import { FiscalDeleteTaxGroupByIdHandler } from '@app/fiscal/tax-group/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fiscal] tax-group')
@Controller('fiscal/tax-group/delete')
@Auth('fiscal.taxGroup.delete')
export class FiscalDeleteTaxGroupByIdController {
  constructor(private readonly handler: FiscalDeleteTaxGroupByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete tax-group by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: FiscalTaxGroupDto,
  })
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
