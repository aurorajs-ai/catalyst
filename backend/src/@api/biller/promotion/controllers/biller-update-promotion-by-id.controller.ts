/**
 * @aurora-catalyst-generated
 * @source cliter/biller/promotion.aurora.yaml
 */
import { BillerPromotionDto, BillerUpdatePromotionByIdDto } from '@api/biller/promotion';
import { BillerUpdatePromotionByIdHandler } from '@app/biller/promotion';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] promotion')
@Controller('biller/promotion/update')
@Auth('biller.promotion.update')
export class BillerUpdatePromotionByIdController {
  constructor(private readonly handler: BillerUpdatePromotionByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update promotion by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BillerPromotionDto,
  })
  async main(
    @Body() payload: BillerUpdatePromotionByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
