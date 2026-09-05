/**
 * @aurora-catalyst-generated
 * @source cliter/biller/remittance.aurora.yaml
 */
import { BillerRemittanceDto } from '@api/biller/remittance';
import { BillerFindRemittanceHandler } from '@app/biller/remittance';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] remittance')
@Controller('biller/remittance/find')
@Auth('biller.remittance.get')
export class BillerFindRemittanceController {
  constructor(private readonly handler: BillerFindRemittanceHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find remittance according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: BillerRemittanceDto,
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
