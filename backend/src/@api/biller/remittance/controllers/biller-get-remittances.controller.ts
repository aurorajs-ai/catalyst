/**
 * @aurora-catalyst-generated
 * @source cliter/biller/remittance.aurora.yaml
 */
import { BillerRemittanceDto } from '@api/biller/remittance';
import { BillerGetRemittancesHandler } from '@app/biller/remittance';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] remittance')
@Controller('biller/remittances/get')
@Auth('biller.remittance.get')
export class BillerGetRemittancesController {
  constructor(private readonly handler: BillerGetRemittancesHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get remittances according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [BillerRemittanceDto],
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
