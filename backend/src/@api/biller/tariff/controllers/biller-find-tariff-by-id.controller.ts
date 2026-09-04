/**
 * @aurora-catalyst-generated
 * @source cliter/biller/tariff.aurora.yaml
 */
import { BillerTariffDto } from '@api/biller/tariff';
import { BillerFindTariffByIdHandler } from '@app/biller/tariff';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] tariff')
@Controller('biller/tariff/find')
@Auth('biller.tariff.get')
export class BillerFindTariffByIdController {
  constructor(private readonly handler: BillerFindTariffByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find tariff by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: BillerTariffDto,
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
