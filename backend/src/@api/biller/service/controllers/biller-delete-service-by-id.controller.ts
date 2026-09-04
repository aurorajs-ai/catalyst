/**
 * @aurora-catalyst-generated
 * @source cliter/biller/service.aurora.yaml
 */
import { BillerServiceDto } from '@api/biller/service';
import { BillerDeleteServiceByIdHandler } from '@app/biller/service';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] service')
@Controller('biller/service/delete')
@Auth('biller.service.delete')
export class BillerDeleteServiceByIdController {
  constructor(private readonly handler: BillerDeleteServiceByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete service by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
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
