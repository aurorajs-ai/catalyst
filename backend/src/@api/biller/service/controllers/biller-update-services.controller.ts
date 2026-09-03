/**
 * @aurora-catalyst-generated
 * @source cliter/biller/service.aurora.yaml
 */
import { BillerServiceDto, BillerUpdateServicesDto } from '@api/biller/service';
import { BillerUpdateServicesHandler } from '@app/biller/service';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] service')
@Controller('biller/services/update')
@Auth('biller.service.update')
export class BillerUpdateServicesController {
  constructor(private readonly handler: BillerUpdateServicesHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update services' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BillerServiceDto,
  })
  async main(
    @Body('payload') payload: BillerUpdateServicesDto,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
    });
  }
}
