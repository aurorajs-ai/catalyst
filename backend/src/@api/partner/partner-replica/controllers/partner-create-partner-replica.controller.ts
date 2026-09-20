/**
 * @aurora-catalyst-generated
 * @source cliter/partner/partner-replica.aurora.yaml
 */
import {
  PartnerCreatePartnerReplicaDto,
  PartnerPartnerReplicaDto,
} from '@api/partner/partner-replica/index.js';
import { PartnerCreatePartnerReplicaHandler } from '@app/partner/partner-replica/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[partner] partner-replica')
@Controller('partner/partner-replica/create')
@Auth('partner.partnerReplica.create')
export class PartnerCreatePartnerReplicaController {
  constructor(private readonly handler: PartnerCreatePartnerReplicaHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create partner-replica' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: PartnerPartnerReplicaDto,
  })
  async main(
    @Body() payload: PartnerCreatePartnerReplicaDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
