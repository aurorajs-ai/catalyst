/**
 * @aurora-catalyst-generated
 * @source cliter/biller/transit.aurora.yaml
 */
import { BillerTransitDto, BillerUpdateTransitByIdDto } from '@api/biller/transit';
import { BillerUpdateTransitByIdHandler } from '@app/biller/transit';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] transit')
@Controller('biller/transit/update')
@Auth('biller.transit.update')
export class BillerUpdateTransitByIdController {
  constructor(private readonly handler: BillerUpdateTransitByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update transit by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BillerTransitDto,
  })
  async main(
    @Body() payload: BillerUpdateTransitByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
    });
  }
}
