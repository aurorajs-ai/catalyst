/**
 * @aurora-catalyst-generated
 * @source cliter/biller/service.aurora.yaml
 */
import { BillerServiceDto, BillerUpdateServiceByIdDto } from '@api/biller/service';
import { BillerUpdateServiceByIdHandler } from '@app/biller/service';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] service')
@Controller('biller/service/update')
@Auth('biller.service.update')
export class BillerUpdateServiceByIdController {
  constructor(private readonly handler: BillerUpdateServiceByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update service by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BillerServiceDto,
  })
  async main(
    @Body() payload: BillerUpdateServiceByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
    });
  }
}
