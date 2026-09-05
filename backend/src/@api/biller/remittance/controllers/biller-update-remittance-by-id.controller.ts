/**
 * @aurora-catalyst-generated
 * @source cliter/biller/remittance.aurora.yaml
 */
import { BillerRemittanceDto, BillerUpdateRemittanceByIdDto } from '@api/biller/remittance';
import { BillerUpdateRemittanceByIdHandler } from '@app/biller/remittance';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] remittance')
@Controller('biller/remittance/update')
@Auth('biller.remittance.update')
export class BillerUpdateRemittanceByIdController {
  constructor(private readonly handler: BillerUpdateRemittanceByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update remittance by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BillerRemittanceDto,
  })
  async main(
    @Body() payload: BillerUpdateRemittanceByIdDto,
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
