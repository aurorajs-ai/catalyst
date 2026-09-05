/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-stage.aurora.yaml
 */
import { BillerBillingRunStageDto } from '@api/biller/billing-run-stage';
import { BillerFindBillingRunStageByIdHandler } from '@app/biller/billing-run-stage';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] billing-run-stage')
@Controller('biller/billing-run-stage/find')
@Auth('biller.billingRunStage.get')
export class BillerFindBillingRunStageByIdController {
  constructor(private readonly handler: BillerFindBillingRunStageByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find billing-run-stage by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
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
