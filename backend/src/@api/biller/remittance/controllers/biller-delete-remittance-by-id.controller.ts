/**
 * @aurora-catalyst-generated
 * @source cliter/biller/remittance.aurora.yaml
 */
import { BillerRemittanceDto } from '@api/biller/remittance';
import { BillerDeleteRemittanceByIdHandler } from '@app/biller/remittance';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] remittance')
@Controller('biller/remittance/delete')
@Auth('biller.remittance.delete')
export class BillerDeleteRemittanceByIdController {
  constructor(private readonly handler: BillerDeleteRemittanceByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete remittance by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: BillerRemittanceDto,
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
