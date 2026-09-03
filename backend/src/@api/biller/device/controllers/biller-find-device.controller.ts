/**
 * @aurora-catalyst-generated
 * @source cliter/biller/device.aurora.yaml
 */
import { BillerDeviceDto } from '@api/biller/device';
import { BillerFindDeviceHandler } from '@app/biller/device';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] device')
@Controller('biller/device/find')
@Auth('biller.device.get')
export class BillerFindDeviceController {
  constructor(private readonly handler: BillerFindDeviceHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find device according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: BillerDeviceDto,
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
