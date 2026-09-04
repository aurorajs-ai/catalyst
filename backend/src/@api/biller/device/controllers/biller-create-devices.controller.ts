/**
 * @aurora-catalyst-generated
 * @source cliter/biller/device.aurora.yaml
 */
import { BillerCreateDeviceDto, BillerDeviceDto } from '@api/biller/device';
import { BillerCreateDevicesHandler } from '@app/biller/device';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] device')
@Controller('biller/devices/create')
@Auth('biller.device.create')
export class BillerCreateDevicesController {
  constructor(private readonly handler: BillerCreateDevicesHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create devices in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [BillerDeviceDto],
  })
  @ApiBody({ type: [BillerCreateDeviceDto] })
  async main(
    @Body() payload: BillerCreateDeviceDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
