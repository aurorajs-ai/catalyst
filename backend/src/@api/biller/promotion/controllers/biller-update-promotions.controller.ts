/**
 * @aurora-catalyst-generated
 * @source cliter/biller/promotion.aurora.yaml
 */
import { BillerPromotionDto, BillerUpdatePromotionsDto } from '@api/biller/promotion';
import { BillerUpdatePromotionsHandler } from '@app/biller/promotion';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] promotion')
@Controller('biller/promotions/update')
@Auth('biller.promotion.update')
export class BillerUpdatePromotionsController {
  constructor(private readonly handler: BillerUpdatePromotionsHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update promotions' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BillerPromotionDto,
  })
  async main(
    @Body('payload') payload: BillerUpdatePromotionsDto,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
