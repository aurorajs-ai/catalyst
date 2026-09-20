/**
 * @aurora-catalyst-generated
 * @source cliter/partner/partner-replica.aurora.yaml
 */
import { PartnerPartnerReplicaDto } from '@api/partner/partner-replica/index.js';
import { PartnerDeletePartnerReplicasHandler } from '@app/partner/partner-replica/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[partner] partner-replica')
@Controller('partner/partner-replicas/delete')
@Auth('partner.partnerReplica.delete')
export class PartnerDeletePartnerReplicasController {
  constructor(private readonly handler: PartnerDeletePartnerReplicasHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete partner-replicas in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [PartnerPartnerReplicaDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
