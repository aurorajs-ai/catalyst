/**
 * @aurora-catalyst-generated
 * @source cliter/lacrem/shipment.aurora.yaml
 */
import { LacremShipment } from '@api/graphql';
import { LacremSequelizeShipmentRepository } from '@app/lacrem/shipment';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';

@Injectable()
export class LacremFindShipmentByIdService {
  constructor(private readonly repository: LacremSequelizeShipmentRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<LacremShipment> {
    return await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });
  }
}
