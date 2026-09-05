/**
 * @aurora-catalyst-generated
 * @source cliter/biller/remittance.aurora.yaml
 */
import { BillerRemittanceDto, BillerUpdateRemittancesDto } from '@api/biller/remittance';
import { BillerUpdateRemittancesHandler } from '@app/biller/remittance';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] remittance')
@Controller('biller/remittances/update')
@Auth('biller.remittance.update')
export class BillerUpdateRemittancesController {
  constructor(private readonly handler: BillerUpdateRemittancesHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update remittances' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BillerRemittanceDto,
  })
  async main(
    @Body('payload') payload: BillerUpdateRemittancesDto,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
