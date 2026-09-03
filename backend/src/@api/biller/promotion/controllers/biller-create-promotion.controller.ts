/**
 * @aurora-catalyst-generated
 * @source cliter/biller/promotion.aurora.yaml
 */
import { BillerCreatePromotionDto, BillerPromotionDto } from '@api/biller/promotion';
import { BillerCreatePromotionHandler } from '@app/biller/promotion';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] promotion')
@Controller('biller/promotion/create')
@Auth('biller.promotion.create')
export class BillerCreatePromotionController {
  constructor(private readonly handler: BillerCreatePromotionHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create promotion' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: BillerPromotionDto,
  })
  async main(
    @Body() payload: BillerCreatePromotionDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
