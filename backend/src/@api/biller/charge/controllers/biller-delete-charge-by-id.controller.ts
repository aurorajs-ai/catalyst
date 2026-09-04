/**
 * @aurora-catalyst-generated
 * @source cliter/biller/charge.aurora.yaml
 */
import { BillerChargeDto } from '@api/biller/charge';
import { BillerDeleteChargeByIdHandler } from '@app/biller/charge';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] charge')
@Controller('biller/charge/delete')
@Auth('biller.charge.delete')
export class BillerDeleteChargeByIdController {
  constructor(private readonly handler: BillerDeleteChargeByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete charge by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: BillerChargeDto,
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
