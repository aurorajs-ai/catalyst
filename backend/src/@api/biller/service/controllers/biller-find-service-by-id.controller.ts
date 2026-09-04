/**
 * @aurora-catalyst-generated
 * @source cliter/biller/service.aurora.yaml
 */
import { BillerServiceDto } from '@api/biller/service';
import { BillerFindServiceByIdHandler } from '@app/biller/service';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] service')
@Controller('biller/service/find')
@Auth('biller.service.get')
export class BillerFindServiceByIdController {
  constructor(private readonly handler: BillerFindServiceByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find service by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: BillerServiceDto,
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
