/**
 * @aurora-catalyst-generated
 * @source cliter/biller/promotion.aurora.yaml
 */
import { BillerPromotionDto } from '@api/biller/promotion';
import { BillerFindPromotionHandler } from '@app/biller/promotion';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] promotion')
@Controller('biller/promotion/find')
@Auth('biller.promotion.get')
export class BillerFindPromotionController {
  constructor(private readonly handler: BillerFindPromotionHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find promotion according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: BillerPromotionDto,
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
