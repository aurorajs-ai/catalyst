/**
 * @aurora-catalyst-generated
 * @source cliter/biller/charge.aurora.yaml
 */
import { BillerChargeDto, BillerUpdateChargesDto } from '@api/biller/charge';
import { BillerUpdateChargesHandler } from '@app/biller/charge';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] charge')
@Controller('biller/charges/update')
@Auth('biller.charge.update')
export class BillerUpdateChargesController {
  constructor(private readonly handler: BillerUpdateChargesHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update charges' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BillerChargeDto,
  })
  async main(
    @Body('payload') payload: BillerUpdateChargesDto,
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
