/**
 * @aurora-catalyst-generated
 * @source cliter/partner/partner-replica.aurora.yaml
 */
import { PartnerPartnerReplicaDto } from '@api/partner/partner-replica/index.js';
import { PartnerGetPartnerReplicasHandler } from '@app/partner/partner-replica/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[partner] partner-replica')
@Controller('partner/partner-replicas/get')
@Auth('partner.partnerReplica.get')
export class PartnerGetPartnerReplicasController {
  constructor(private readonly handler: PartnerGetPartnerReplicasHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get partner-replicas according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [PartnerPartnerReplicaDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
