/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-group.module.yaml
 */
import { FiscalTaxGroupDto } from '@api/fiscal/tax-group/index.js';
import { FiscalFindTaxGroupByIdHandler } from '@app/fiscal/tax-group/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fiscal] tax-group')
@Controller('fiscal/tax-group/find')
@Auth('fiscal.taxGroup.get')
export class FiscalFindTaxGroupByIdController {
  constructor(private readonly handler: FiscalFindTaxGroupByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find tax-group by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: FiscalTaxGroupDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
