/**
 * @aurora-catalyst-generated
 * @source cliter/biller/promotion.aurora.yaml
 */
import { BillerPromotionDto } from '@api/biller/promotion';
import { BillerDeletePromotionByIdHandler } from '@app/biller/promotion';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] promotion')
@Controller('biller/promotion/delete')
@Auth('biller.promotion.delete')
export class BillerDeletePromotionByIdController {
  constructor(private readonly handler: BillerDeletePromotionByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete promotion by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: BillerPromotionDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
