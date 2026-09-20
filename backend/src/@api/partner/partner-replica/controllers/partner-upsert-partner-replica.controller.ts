/**
 * @aurora-catalyst-generated
 * @source cliter/partner/partner-replica.aurora.yaml
 */
import {
  PartnerPartnerReplicaDto,
  PartnerUpdatePartnerReplicaByIdDto,
} from '@api/partner/partner-replica/index.js';
import { PartnerUpsertPartnerReplicaHandler } from '@app/partner/partner-replica/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[partner] partner-replica')
@Controller('partner/partner-replica/upsert')
@Auth('partner.partnerReplica.upsert')
export class PartnerUpsertPartnerReplicaController {
  constructor(private readonly handler: PartnerUpsertPartnerReplicaHandler) {}

  @Post()
  @ApiOperation({ summary: 'Upsert partner-replica' })
  @ApiCreatedResponse({
    description: 'The record has been successfully upserted.',
    type: PartnerPartnerReplicaDto,
  })
  async main(
    @Body() payload: PartnerUpdatePartnerReplicaByIdDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
