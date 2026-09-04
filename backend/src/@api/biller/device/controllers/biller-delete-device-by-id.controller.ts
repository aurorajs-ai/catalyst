/**
 * @aurora-catalyst-generated
 * @source cliter/biller/device.aurora.yaml
 */
import { BillerDeviceDto } from '@api/biller/device';
import { BillerDeleteDeviceByIdHandler } from '@app/biller/device';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] device')
@Controller('biller/device/delete')
@Auth('biller.device.delete')
export class BillerDeleteDeviceByIdController {
  constructor(private readonly handler: BillerDeleteDeviceByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete device by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: BillerDeviceDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
