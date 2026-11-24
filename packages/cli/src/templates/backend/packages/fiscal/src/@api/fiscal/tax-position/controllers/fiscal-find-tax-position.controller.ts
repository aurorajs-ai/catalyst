/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-position.module.yaml
 */
import { FiscalTaxPositionDto } from '@api/fiscal/tax-position/index.js';
import { FiscalFindTaxPositionHandler } from '@app/fiscal/tax-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[fiscal] tax-position')
@Controller('fiscal/tax-position/find')
@Auth('fiscal.taxPosition.get')
export class FiscalFindTaxPositionController {
  constructor(private readonly handler: FiscalFindTaxPositionHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find tax-position according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: FiscalTaxPositionDto,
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
