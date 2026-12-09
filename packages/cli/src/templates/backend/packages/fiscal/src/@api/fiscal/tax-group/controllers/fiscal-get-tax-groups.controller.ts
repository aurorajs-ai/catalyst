/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-group.module.yaml
 */
import { FiscalTaxGroupDto } from '@api/fiscal/tax-group/index.js';
import { FiscalGetTaxGroupsHandler } from '@app/fiscal/tax-group/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[fiscal] tax-group')
@Controller('fiscal/tax-groups/get')
@Auth('fiscal.taxGroup.get')
export class FiscalGetTaxGroupsController {
  constructor(private readonly handler: FiscalGetTaxGroupsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get tax-groups according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [FiscalTaxGroupDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
