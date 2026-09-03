/**
 * @aurora-catalyst-generated
 * @source cliter/biller/charge.aurora.yaml
 */
import { BillerChargeDto, BillerUpdateChargeByIdDto } from '@api/biller/charge';
import { BillerUpdateChargeByIdHandler } from '@app/biller/charge';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] charge')
@Controller('biller/charge/update')
@Auth('biller.charge.update')
export class BillerUpdateChargeByIdController {
  constructor(private readonly handler: BillerUpdateChargeByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update charge by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BillerChargeDto,
  })
  async main(
    @Body() payload: BillerUpdateChargeByIdDto,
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
