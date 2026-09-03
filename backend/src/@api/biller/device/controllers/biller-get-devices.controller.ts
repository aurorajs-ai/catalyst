/**
 * @aurora-catalyst-generated
 * @source cliter/biller/device.aurora.yaml
 */
import { BillerDeviceDto } from '@api/biller/device';
import { BillerGetDevicesHandler } from '@app/biller/device';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] device')
@Controller('biller/devices/get')
@Auth('biller.device.get')
export class BillerGetDevicesController {
  constructor(private readonly handler: BillerGetDevicesHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get devices according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [BillerDeviceDto],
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
