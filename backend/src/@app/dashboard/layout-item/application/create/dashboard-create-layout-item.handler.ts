/**
 * @aurora-catalyst-generated
 * @source blueprint/dashboard/layout-item.module.yaml
 */
import { DashboardCreateLayoutItemInput, DashboardLayoutItem } from '@api/graphql.js';
import { DashboardCreateLayoutItemService } from '@app/dashboard/layout-item/application/create/dashboard-create-layout-item.service.js';
import { DashboardFindLayoutItemByIdService } from '@app/dashboard/layout-item/application/find/dashboard-find-layout-item-by-id.service.js';
import { DashboardLayoutItemFieldSchema } from '@app/dashboard/layout-item/domain/index.js';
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
  @ApplySchema({ schema: DashboardLayoutItemFieldSchema, operation: 'create' })
  async main(
    payload: DashboardCreateLayoutItemInput,
    handlerMeta?: HandlerMeta,
  ): Promise<DashboardLayoutItem> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
