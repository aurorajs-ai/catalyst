/**
 * @aurora-catalyst-generated
 * @source cliter/biller/device.aurora.yaml
 */
import { BillerCreateDeviceDto, BillerDeviceDto } from '@api/biller/device';
import { BillerCreateDeviceHandler } from '@app/biller/device';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] device')
@Controller('biller/device/create')
@Auth('biller.device.create')
export class BillerCreateDeviceController {
  constructor(private readonly handler: BillerCreateDeviceHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create device' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: BillerDeviceDto,
  })
  async main(
    @Body() payload: BillerCreateDeviceDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
