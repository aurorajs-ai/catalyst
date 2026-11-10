/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position-event.module.yaml
 */
import {
  ProductionPlanningCreateProductionOrderPositionEventInput,
  ProductionPlanningProductionOrderHeaderStatusEnum,
  ProductionPlanningProductionOrderPositionEvent,
  ProductionPlanningProductionOrderPositionStatusEnum,
} from '@api/graphql.js';
// Deep leaf imports (NOT the aggregate barrel): cross-aggregate barrel imports between
// handlers close a circular require (header <-> position <-> position-event), leaving the
// class undefined at decoration time and crashing NestJS DI at boot.
import { ProductionPlanningFindProductionOrderHeaderByIdService } from '@app/production-planning/production-order-header/application/find/production-planning-find-production-order-header-by-id.service.js';
import { ProductionPlanningUpdateProductionOrderHeaderByIdService } from '@app/production-planning/production-order-header/application/update/production-planning-update-production-order-header-by-id.service.js';
import { ProductionPlanningCreateProductionOrderPositionEventService } from '@app/production-planning/production-order-position-event/application/create/production-planning-create-production-order-position-event.service.js';
import { ProductionPlanningFindProductionOrderPositionEventByIdService } from '@app/production-planning/production-order-position-event/application/find/production-planning-find-production-order-position-event-by-id.service.js';
import { ProductionPlanningProductionOrderPositionEventFieldSchema } from '@app/production-planning/production-order-position-event/domain/index.js';
import { ProductionPlanningFindProductionOrderPositionByIdService } from '@app/production-planning/production-order-position/application/find/production-planning-find-production-order-position-by-id.service.js';
import { ProductionPlanningUpdateProductionOrderPositionByIdService } from '@app/production-planning/production-order-position/application/update/production-planning-update-production-order-position-by-id.service.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ProductionPlanningCreateProductionOrderPositionEventHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ProductionPlanningCreateProductionOrderPositionEventService,
    private readonly findByIdService: ProductionPlanningFindProductionOrderPositionEventByIdService,
    private readonly findPositionByIdService: ProductionPlanningFindProductionOrderPositionByIdService,
    private readonly updatePositionByIdService: ProductionPlanningUpdateProductionOrderPositionByIdService,
    private readonly findHeaderByIdService: ProductionPlanningFindProductionOrderHeaderByIdService,
    private readonly updateHeaderByIdService: ProductionPlanningUpdateProductionOrderHeaderByIdService,
  ) {}

  /**
   * Creates an event on a position and applies the start-of-production cascade
   * (ported from the legacy hand-customized create handler):
   *
   * - The position ALWAYS transitions to `IN_PROGRESS`; `position.startDate` is stamped to
   *   NOW() ONLY when it was null (historic start preserved).
   * - The related header ALWAYS transitions to `IN_PROGRESS`; `header.startDate` follows the
   *   same conditional stamping.
   *
   * Emits `productionPlanning.productionOrderPosition.updated` manually (bare position id —
   * the position mutation here goes through the Drizzle service directly, bypassing the
   * `@EmitEvent`-decorated standard update handler) so the D7 live-push subscriber refreshes
   * the affected operators' dashboards.
   *
   * Operator attribution: `accountId` is stamped SERVER-SIDE from the authenticated account
   * (resolved via `@CurrentAccount()` by both transports, same pattern as the sibling
   * `get-events-by-account` flow) — a client-supplied `accountId` is always overridden,
   * never trusted.
   *
   * @rule BR-PROD-HEADER-001 — Cascada de IN_PROGRESS al crear el primer evento (header).
   * @rule BR-PROD-POSITION-003 — Sello de position.startDate al crear el primer evento (regla hermana).
   */
  @EmitEvent('productionPlanning.productionOrderPositionEvent.created')
  @ApplySchema({
    schema: ProductionPlanningProductionOrderPositionEventFieldSchema,
    payloadIndex: 1,
    operation: 'create',
  })
  async main(
    accountId: string,
    payload: ProductionPlanningCreateProductionOrderPositionEventInput,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningProductionOrderPositionEvent> {
    await this.createService.main({ ...payload, accountId }, handlerMeta);

    // Load the position to access its header and to decide whether to stamp
    // position.startDate for the first time.
    const position = await this.findPositionByIdService.main(payload.productionOrderPositionId);

    // Transition position to IN_PROGRESS, stamping startDate the first time production
    // effectively starts on this position (no prior startDate recorded). Symmetric to the
    // header cascade below.
    await this.updatePositionByIdService.main(
      {
        id: payload.productionOrderPositionId,
        status: ProductionPlanningProductionOrderPositionStatusEnum.IN_PROGRESS,
        ...(position.startDate ? {} : { startDate: new Date().toISOString() }),
      },
      undefined,
      undefined,
    );

    // Header cascade wrapped in try/finally: the emit MUST fire even if this section fails,
    // because the event and the position transition above are ALREADY persisted at this point —
    // swallowing the push would leave the operators' dashboards stale while the exception still
    // propagates to the caller.
    try {
      // Load the header to decide whether to stamp startDate for the first time.
      const header = await this.findHeaderByIdService.main(position.productionOrderHeaderId);

      if (!header) {
        throw new NotFoundException(
          `ProductionPlanningProductionOrderHeader with id: ${position.productionOrderHeaderId}, not found`,
        );
      }

      // Transition the related header to IN_PROGRESS, stamping startDate the first time
      // production effectively starts (no prior startDate recorded).
      await this.updateHeaderByIdService.main(
        {
          id: position.productionOrderHeaderId,
          status: ProductionPlanningProductionOrderHeaderStatusEnum.IN_PROGRESS,
          ...(header.startDate ? {} : { startDate: new Date().toISOString() }),
        },
        undefined,
        undefined,
      );
    } finally {
      // Emitted in a `finally` AFTER the header update: on the happy path the D7 live-push
      // subscriber's refresh re-query never reads a stale (pre-cascade) header; on a header
      // failure the push still fires for the position change that DID persist.
      this.eventEmitter.emit('productionPlanning.productionOrderPosition.updated', {
        payload: payload.productionOrderPositionId,
        meta: { timestamp: new Date().toISOString() },
      });
    }

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
