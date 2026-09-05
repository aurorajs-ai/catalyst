/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-stage.aurora.yaml
 */
import { BillerBillingRunStageDto } from '@api/biller/billing-run-stage';
import { BillerDeleteBillingRunStageByIdHandler } from '@app/biller/billing-run-stage';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] billing-run-stage')
@Controller('biller/billing-run-stage/delete')
@Auth('biller.billingRunStage.delete')
export class BillerDeleteBillingRunStageByIdController {
  constructor(private readonly handler: BillerDeleteBillingRunStageByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete billing-run-stage by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: BillerBillingRunStageDto,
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
