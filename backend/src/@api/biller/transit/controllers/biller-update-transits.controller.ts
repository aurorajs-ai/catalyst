/**
 * @aurora-catalyst-generated
 * @source cliter/biller/transit.aurora.yaml
 */
import { BillerTransitDto, BillerUpdateTransitsDto } from '@api/biller/transit';
import { BillerUpdateTransitsHandler } from '@app/biller/transit';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] transit')
@Controller('biller/transits/update')
@Auth('biller.transit.update')
export class BillerUpdateTransitsController {
  constructor(private readonly handler: BillerUpdateTransitsHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update transits' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BillerTransitDto,
  })
  async main(
    @Body('payload') payload: BillerUpdateTransitsDto,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
    });
  }
}
