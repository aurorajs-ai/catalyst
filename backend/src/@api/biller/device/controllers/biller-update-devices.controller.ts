/**
 * @aurora-catalyst-generated
 * @source cliter/biller/device.aurora.yaml
 */
import { BillerDeviceDto, BillerUpdateDevicesDto } from '@api/biller/device';
import { BillerUpdateDevicesHandler } from '@app/biller/device';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] device')
@Controller('biller/devices/update')
@Auth('biller.device.update')
export class BillerUpdateDevicesController {
  constructor(private readonly handler: BillerUpdateDevicesHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update devices' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BillerDeviceDto,
  })
  async main(
    @Body('payload') payload: BillerUpdateDevicesDto,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
