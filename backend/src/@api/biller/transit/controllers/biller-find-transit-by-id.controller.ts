/**
 * @aurora-catalyst-generated
 * @source cliter/biller/transit.aurora.yaml
 */
import { BillerTransitDto } from '@api/biller/transit';
import { BillerFindTransitByIdHandler } from '@app/biller/transit';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] transit')
@Controller('biller/transit/find')
@Auth('biller.transit.get')
export class BillerFindTransitByIdController {
  constructor(private readonly handler: BillerFindTransitByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find transit by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: BillerTransitDto,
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
