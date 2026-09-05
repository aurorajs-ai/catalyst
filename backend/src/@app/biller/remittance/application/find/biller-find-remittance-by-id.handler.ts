/**
 * @aurora-catalyst-generated
 * @source cliter/biller/remittance.aurora.yaml
 */
import { BillerRemittance } from '@api/graphql';
import { BillerFindRemittanceByIdService } from '@app/biller/remittance/application/find/biller-find-remittance-by-id.service';
import { BillerRemittanceFieldSchema } from '@app/biller/remittance/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BillerFindRemittanceByIdHandler {
  constructor(private readonly findByIdService: BillerFindRemittanceByIdService) {}

  @Format(BillerRemittanceFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerRemittance> {
    const remittance = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!remittance) {
      throw new NotFoundException(`BillerRemittance with id: ${id}, not found`);
    }

    return remittance;
  }
}
