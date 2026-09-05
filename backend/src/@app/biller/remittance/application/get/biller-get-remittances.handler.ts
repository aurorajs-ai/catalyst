/**
 * @aurora-catalyst-generated
 * @source cliter/biller/remittance.aurora.yaml
 */
import { BillerRemittance } from '@api/graphql';
import { BillerGetRemittancesService } from '@app/biller/remittance/application/get/biller-get-remittances.service';
import { BillerRemittanceFieldSchema } from '@app/biller/remittance/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerGetRemittancesHandler {
  constructor(private readonly getService: BillerGetRemittancesService) {}

  @Format(BillerRemittanceFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerRemittance[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
