/**
 * @aurora-catalyst-generated
 * @source cliter/dashboard/layout-item.aurora.yaml
 */
import { DashboardCreateLayoutItemInput, DashboardLayoutItem } from '@api/graphql';
import {
  DashboardCreateLayoutItemService,
  DashboardFindLayoutItemByIdService,
} from '@app/dashboard/layout-item';
import { DashboardLayoutItemFieldSchema } from '@app/dashboard/layout-item/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class DashboardCreateLayoutItemHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: DashboardCreateLayoutItemService,
    private readonly findByIdService: DashboardFindLayoutItemByIdService,
  ) {}

  @EmitEvent('dashboard.layoutItem.created')
  @ApplySchema(DashboardLayoutItemFieldSchema)
  async main(
    payload: DashboardCreateLayoutItemInput,
    handlerMeta?: HandlerMeta,
  ): Promise<DashboardLayoutItem> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
