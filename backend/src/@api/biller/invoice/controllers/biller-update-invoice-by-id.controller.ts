/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice.aurora.yaml
 */
import { BillerInvoiceDto, BillerUpdateInvoiceByIdDto } from '@api/biller/invoice';
import { BillerUpdateInvoiceByIdHandler } from '@app/biller/invoice';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] invoice')
@Controller('biller/invoice/update')
@Auth('biller.invoice.update')
export class BillerUpdateInvoiceByIdController {
  constructor(private readonly handler: BillerUpdateInvoiceByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update invoice by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BillerInvoiceDto,
  })
  async main(
    @Body() payload: BillerUpdateInvoiceByIdDto,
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
