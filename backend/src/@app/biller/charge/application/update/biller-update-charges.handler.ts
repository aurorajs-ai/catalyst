/**
 * @aurora-catalyst-generated
 * @source cliter/biller/charge.aurora.yaml
 */
import { BillerCharge, BillerUpdateChargesInput } from '@api/graphql';
import { BillerGetChargesService } from '@app/biller/charge/application/get/biller-get-charges.service';
import { BillerUpdateChargesService } from '@app/biller/charge/application/update/biller-update-charges.service';
import { BillerChargeFieldSchema } from '@app/biller/charge/domain';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerUpdateChargesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: BillerUpdateChargesService,
    private readonly getService: BillerGetChargesService,
  ) {}

  @EmitEvent('biller.charge.updated')
  @ApplySchema({ schema: BillerChargeFieldSchema, operation: 'update' })
  async main(
    payload: BillerUpdateChargesInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerCharge[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
