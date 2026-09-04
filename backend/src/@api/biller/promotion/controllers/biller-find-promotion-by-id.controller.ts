/**
 * @aurora-catalyst-generated
 * @source cliter/biller/promotion.aurora.yaml
 */
import { BillerPromotionDto } from '@api/biller/promotion';
import { BillerFindPromotionByIdHandler } from '@app/biller/promotion';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] promotion')
@Controller('biller/promotion/find')
@Auth('biller.promotion.get')
export class BillerFindPromotionByIdController {
  constructor(private readonly handler: BillerFindPromotionByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find promotion by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: BillerPromotionDto,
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
