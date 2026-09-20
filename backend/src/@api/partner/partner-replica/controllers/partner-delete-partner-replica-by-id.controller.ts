/**
 * @aurora-catalyst-generated
 * @source cliter/partner/partner-replica.aurora.yaml
 */
import { PartnerPartnerReplicaDto } from '@api/partner/partner-replica/index.js';
import { PartnerDeletePartnerReplicaByIdHandler } from '@app/partner/partner-replica/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[partner] partner-replica')
@Controller('partner/partner-replica/delete')
@Auth('partner.partnerReplica.delete')
export class PartnerDeletePartnerReplicaByIdController {
  constructor(private readonly handler: PartnerDeletePartnerReplicaByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete partner-replica by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: PartnerPartnerReplicaDto,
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
