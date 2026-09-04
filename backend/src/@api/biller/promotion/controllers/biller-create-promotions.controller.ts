/**
 * @aurora-catalyst-generated
 * @source cliter/biller/promotion.aurora.yaml
 */
import { BillerCreatePromotionDto, BillerPromotionDto } from '@api/biller/promotion';
import { BillerCreatePromotionsHandler } from '@app/biller/promotion';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] promotion')
@Controller('biller/promotions/create')
@Auth('biller.promotion.create')
export class BillerCreatePromotionsController {
  constructor(private readonly handler: BillerCreatePromotionsHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create promotions in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [BillerPromotionDto],
  })
  @ApiBody({ type: [BillerCreatePromotionDto] })
  async main(
    @Body() payload: BillerCreatePromotionDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
