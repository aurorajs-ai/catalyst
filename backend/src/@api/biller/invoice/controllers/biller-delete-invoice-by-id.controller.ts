/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice.aurora.yaml
 */
import { BillerInvoiceDto } from '@api/biller/invoice';
import { BillerDeleteInvoiceByIdHandler } from '@app/biller/invoice';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] invoice')
@Controller('biller/invoice/delete')
@Auth('biller.invoice.delete')
export class BillerDeleteInvoiceByIdController {
  constructor(private readonly handler: BillerDeleteInvoiceByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete invoice by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: BillerInvoiceDto,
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
