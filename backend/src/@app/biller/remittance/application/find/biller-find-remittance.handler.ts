/**
 * @aurora-catalyst-generated
 * @source cliter/biller/remittance.aurora.yaml
 */
import { BillerRemittance } from '@api/graphql';
import { BillerFindRemittanceService } from '@app/biller/remittance/application/find/biller-find-remittance.service';
import { BillerRemittanceFieldSchema } from '@app/biller/remittance/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BillerFindRemittanceHandler {
  constructor(private readonly findService: BillerFindRemittanceService) {}

  @Format(BillerRemittanceFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerRemittance> {
    const remittance = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!remittance) {
      throw new NotFoundException(`BillerRemittance not found`);
    }

    return remittance;
  }
}
