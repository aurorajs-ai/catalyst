/**
 * @aurora-catalyst-generated
 * @source cliter/biller/transit.aurora.yaml
 */
import { BillerTransitDto } from '@api/biller/transit';
import { BillerFindTransitHandler } from '@app/biller/transit';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] transit')
@Controller('biller/transit/find')
@Auth('biller.transit.get')
export class BillerFindTransitController {
  constructor(private readonly handler: BillerFindTransitHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find transit according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: BillerTransitDto,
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
