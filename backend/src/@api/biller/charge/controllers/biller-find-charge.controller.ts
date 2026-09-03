/**
 * @aurora-catalyst-generated
 * @source cliter/biller/charge.aurora.yaml
 */
import { BillerChargeDto } from '@api/biller/charge';
import { BillerFindChargeHandler } from '@app/biller/charge';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] charge')
@Controller('biller/charge/find')
@Auth('biller.charge.get')
export class BillerFindChargeController {
  constructor(private readonly handler: BillerFindChargeHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find charge according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: BillerChargeDto,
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
