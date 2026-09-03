/**
 * @aurora-catalyst-generated
 * @source cliter/biller/charge.aurora.yaml
 */
import { BillerChargeDto } from '@api/biller/charge';
import { BillerFindChargeByIdHandler } from '@app/biller/charge';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] charge')
@Controller('biller/charge/find')
@Auth('biller.charge.get')
export class BillerFindChargeByIdController {
  constructor(private readonly handler: BillerFindChargeByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find charge by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: BillerChargeDto,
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
