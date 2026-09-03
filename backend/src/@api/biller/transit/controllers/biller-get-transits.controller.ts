/**
 * @aurora-catalyst-generated
 * @source cliter/biller/transit.aurora.yaml
 */
import { BillerTransitDto } from '@api/biller/transit';
import { BillerGetTransitsHandler } from '@app/biller/transit';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] transit')
@Controller('biller/transits/get')
@Auth('biller.transit.get')
export class BillerGetTransitsController {
  constructor(private readonly handler: BillerGetTransitsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get transits according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [BillerTransitDto],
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
