/**
 * @aurora-catalyst-generated
 * @source cliter/biller/device.aurora.yaml
 */
import { BillerDeviceDto, BillerUpdateDeviceByIdDto } from '@api/biller/device';
import { BillerUpdateDeviceByIdHandler } from '@app/biller/device';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] device')
@Controller('biller/device/update')
@Auth('biller.device.update')
export class BillerUpdateDeviceByIdController {
  constructor(private readonly handler: BillerUpdateDeviceByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update device by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BillerDeviceDto,
  })
  async main(
    @Body() payload: BillerUpdateDeviceByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
