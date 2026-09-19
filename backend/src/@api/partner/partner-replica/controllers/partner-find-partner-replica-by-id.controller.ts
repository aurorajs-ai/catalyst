/**
 * @aurora-catalyst-generated
 * @source cliter/partner/partner-replica.aurora.yaml
 */
import { PartnerPartnerReplicaDto } from '@api/partner/partner-replica/index.js';
import { PartnerFindPartnerReplicaByIdHandler } from '@app/partner/partner-replica/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[partner] partner-replica')
@Controller('partner/partner-replica/find')
@Auth('partner.partnerReplica.get')
export class PartnerFindPartnerReplicaByIdController {
  constructor(private readonly handler: PartnerFindPartnerReplicaByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find partner-replica by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: PartnerPartnerReplicaDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
