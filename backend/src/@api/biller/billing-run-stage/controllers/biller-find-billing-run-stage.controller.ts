/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-stage.aurora.yaml
 */
import { BillerBillingRunStageDto } from '@api/biller/billing-run-stage';
import { BillerFindBillingRunStageHandler } from '@app/biller/billing-run-stage';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] billing-run-stage')
@Controller('biller/billing-run-stage/find')
@Auth('biller.billingRunStage.get')
export class BillerFindBillingRunStageController {
  constructor(private readonly handler: BillerFindBillingRunStageHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find billing-run-stage according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: BillerBillingRunStageDto,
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
