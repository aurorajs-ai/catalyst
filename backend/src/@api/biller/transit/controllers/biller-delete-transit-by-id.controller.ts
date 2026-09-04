/**
 * @aurora-catalyst-generated
 * @source cliter/biller/transit.aurora.yaml
 */
import { BillerTransitDto } from '@api/biller/transit';
import { BillerDeleteTransitByIdHandler } from '@app/biller/transit';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] transit')
@Controller('biller/transit/delete')
@Auth('biller.transit.delete')
export class BillerDeleteTransitByIdController {
  constructor(private readonly handler: BillerDeleteTransitByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete transit by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: BillerTransitDto,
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
