/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-stage.aurora.yaml
 */
import { BillerBillingRunStageDto } from '@api/biller/billing-run-stage';
import { BillerGetBillingRunStagesHandler } from '@app/biller/billing-run-stage';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] billing-run-stage')
@Controller('biller/billing-run-stages/get')
@Auth('biller.billingRunStage.get')
export class BillerGetBillingRunStagesController {
  constructor(private readonly handler: BillerGetBillingRunStagesHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get billing-run-stages according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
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
