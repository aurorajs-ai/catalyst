/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-group.module.yaml
 */
import { FiscalTaxGroupDto, FiscalUpdateTaxGroupsDto } from '@api/fiscal/tax-group/index.js';
import { FiscalUpdateTaxGroupsHandler } from '@app/fiscal/tax-group/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fiscal] tax-group')
@Controller('fiscal/tax-groups/update')
@Auth('fiscal.taxGroup.update')
export class FiscalUpdateTaxGroupsController {
  constructor(private readonly handler: FiscalUpdateTaxGroupsHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update tax-groups' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: FiscalTaxGroupDto,
  })
  async main(
    @Body('payload') payload: FiscalUpdateTaxGroupsDto,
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
