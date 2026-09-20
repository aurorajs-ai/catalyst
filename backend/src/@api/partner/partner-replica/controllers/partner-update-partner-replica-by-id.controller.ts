/**
 * @aurora-catalyst-generated
 * @source cliter/partner/partner-replica.aurora.yaml
 */
import {
  PartnerPartnerReplicaDto,
  PartnerUpdatePartnerReplicaByIdDto,
} from '@api/partner/partner-replica/index.js';
import { PartnerUpdatePartnerReplicaByIdHandler } from '@app/partner/partner-replica/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[partner] partner-replica')
@Controller('partner/partner-replica/update')
@Auth('partner.partnerReplica.update')
export class PartnerUpdatePartnerReplicaByIdController {
  constructor(private readonly handler: PartnerUpdatePartnerReplicaByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update partner-replica by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: PartnerPartnerReplicaDto,
  })
  async main(
    @Body() payload: PartnerUpdatePartnerReplicaByIdDto,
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
