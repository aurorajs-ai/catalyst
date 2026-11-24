/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-group.module.yaml
 */
import { FiscalTaxGroupDto, FiscalUpdateTaxGroupByIdDto } from '@api/fiscal/tax-group/index.js';
import { FiscalUpdateTaxGroupByIdHandler } from '@app/fiscal/tax-group/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fiscal] tax-group')
@Controller('fiscal/tax-group/update')
@Auth('fiscal.taxGroup.update')
export class FiscalUpdateTaxGroupByIdController {
  constructor(private readonly handler: FiscalUpdateTaxGroupByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update tax-group by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: FiscalTaxGroupDto,
  })
  async main(
    @Body() payload: FiscalUpdateTaxGroupByIdDto,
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
