/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-stage.aurora.yaml
 */
import { BillerBillingRunStageDto } from '@api/biller/billing-run-stage';
import { BillerDeleteBillingRunStagesHandler } from '@app/biller/billing-run-stage';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] billing-run-stage')
@Controller('biller/billing-run-stages/delete')
@Auth('biller.billingRunStage.delete')
export class BillerDeleteBillingRunStagesController {
  constructor(private readonly handler: BillerDeleteBillingRunStagesHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete billing-run-stages in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [BillerBillingRunStageDto],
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
