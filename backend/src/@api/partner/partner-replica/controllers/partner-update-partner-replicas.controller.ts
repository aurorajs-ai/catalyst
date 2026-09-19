/**
 * @aurora-catalyst-generated
 * @source cliter/partner/partner-replica.aurora.yaml
 */
import {
  PartnerPartnerReplicaDto,
  PartnerUpdatePartnerReplicasDto,
} from '@api/partner/partner-replica/index.js';
import { PartnerUpdatePartnerReplicasHandler } from '@app/partner/partner-replica/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[partner] partner-replica')
@Controller('partner/partner-replicas/update')
@Auth('partner.partnerReplica.update')
export class PartnerUpdatePartnerReplicasController {
  constructor(private readonly handler: PartnerUpdatePartnerReplicasHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update partner-replicas' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: PartnerPartnerReplicaDto,
  })
  async main(
    @Body('payload') payload: PartnerUpdatePartnerReplicasDto,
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
