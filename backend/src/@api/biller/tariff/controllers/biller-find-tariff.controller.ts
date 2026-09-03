/**
 * @aurora-catalyst-generated
 * @source cliter/biller/tariff.aurora.yaml
 */
import { BillerTariffDto } from '@api/biller/tariff';
import { BillerFindTariffHandler } from '@app/biller/tariff';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] tariff')
@Controller('biller/tariff/find')
@Auth('biller.tariff.get')
export class BillerFindTariffController {
  constructor(private readonly handler: BillerFindTariffHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find tariff according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: BillerTariffDto,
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
