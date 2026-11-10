/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.module.yaml
 */
import {
  ProductionPlanningProductionOrderHeaderStatusEnum,
  ProductionPlanningProductionOrderPosition,
  ProductionPlanningProductionOrderPositionStatusEnum,
} from '@api/graphql.js';
// Deep leaf imports (NOT the aggregate barrel): cross-aggregate barrel imports between
// handlers close a circular require (header <-> position <-> position-event), leaving the
// class undefined at decoration time and crashing NestJS DI at boot.
import { ProductionPlanningFindProductionOrderHeaderByIdService } from '@app/production-planning/production-order-header/application/find/production-planning-find-production-order-header-by-id.service.js';
import { ProductionPlanningUpdateProductionOrderHeaderByIdService } from '@app/production-planning/production-order-header/application/update/production-planning-update-production-order-header-by-id.service.js';
import { ProductionPlanningDeleteProductionOrderPositionByIdService } from '@app/production-planning/production-order-position/application/delete/production-planning-delete-production-order-position-by-id.service.js';
import { ProductionPlanningFindProductionOrderPositionByIdService } from '@app/production-planning/production-order-position/application/find/production-planning-find-production-order-position-by-id.service.js';
import { ProductionPlanningGetProductionOrderPositionsService } from '@app/production-planning/production-order-position/application/get/production-planning-get-production-order-positions.service.js';
import { ProductionPlanningProductionOrderPositionFieldSchema } from '@app/production-planning/production-order-position/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

/**
 * Subset of header.status applicable as the outcome of the re-evaluation cascade after a
 * position is deleted.
 */
type HeaderStatusAfterDelete =
  | ProductionPlanningProductionOrderHeaderStatusEnum.PENDING
  | ProductionPlanningProductionOrderHeaderStatusEnum.IN_PROGRESS
  | ProductionPlanningProductionOrderHeaderStatusEnum.ON_HOLD
  | ProductionPlanningProductionOrderHeaderStatusEnum.DONE;

interface HeaderCascadePayload {
  status: HeaderStatusAfterDelete;
  startDate?: string | null;
  endDate?: string | null;
}

@Injectable()
export class ProductionPlanningDeleteProductionOrderPositionByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: ProductionPlanningDeleteProductionOrderPositionByIdService,
    private readonly findByIdService: ProductionPlanningFindProductionOrderPositionByIdService,
    private readonly getPositionsService: ProductionPlanningGetProductionOrderPositionsService,
    private readonly findHeaderByIdService: ProductionPlanningFindProductionOrderHeaderByIdService,
    private readonly updateHeaderByIdService: ProductionPlanningUpdateProductionOrderHeaderByIdService,
  ) {}

  /**
   * Deletes a position and re-evaluates the associated header's status based on the remaining
   * live siblings (ported from the legacy hand-customized delete handler).
   *
   * Pre-validation:
   * - CANCELLED guard: if `header.status === CANCELLED`, rejects with `400 BadRequest` — a
   *   cancelled campaign admits no mutations.
   *
   * Cascade (exhaustive matrix; the paranoid filter excludes the just-deleted position and any
   * previously soft-deleted one):
   * 1. No live siblings → header `PENDING` + startDate=null + endDate=null.
   * 2. Every sibling `DONE` → header `DONE` + endDate=NOW.
   * 3. Every sibling `PENDING` → header `PENDING` + startDate=null + endDate=null.
   * 4. Mixed `DONE` + `PENDING` (no IN_PROGRESS, no ON_HOLD) → header `ON_HOLD` + endDate=null.
   * 5. ≥1 sibling `IN_PROGRESS` → header `IN_PROGRESS` + endDate=null.
   * 6. ≥1 sibling `ON_HOLD` (no IN_PROGRESS) → header `ON_HOLD` + endDate=null.
   *
   * `totalDuration`, `totalWeight` and `totalProcessedWeight` are preserved in every case.
   *
   * @rule BR-PROD-HEADER-007 — Reevaluación del header tras borrar position + guard CANCELLED.
   */
  @EmitEvent('productionPlanning.productionOrderPosition.deleted')
  @Format(ProductionPlanningProductionOrderPositionFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningProductionOrderPosition> {
    const productionOrderPosition = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!productionOrderPosition) {
      throw new NotFoundException(
        `ProductionPlanningProductionOrderPosition with id: ${id}, not found`,
      );
    }

    const headerId = productionOrderPosition.productionOrderHeaderId;
    const header = await this.findHeaderByIdService.main(headerId);

    if (header?.status === ProductionPlanningProductionOrderHeaderStatusEnum.CANCELLED) {
      throw new BadRequestException('No se permite borrar lotes de una campaña cancelada');
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    const siblings = await this.getPositionsService.main({
      where: { productionOrderHeaderId: { eq: headerId } },
    });

    const cascadePayload = this.computeHeaderCascade(siblings);

    await this.updateHeaderByIdService.main(
      {
        id: headerId,
        ...cascadePayload,
      },
      undefined,
      undefined,
    );

    return productionOrderPosition;
  }

  /**
   * Applies the deterministic 6-case matrix over the set of live sibling statuses. Branch
   * order matters: IN_PROGRESS and ON_HOLD take precedence over the terminal combinations.
   */
  private computeHeaderCascade(
    siblings: ReadonlyArray<{ status: ProductionPlanningProductionOrderPositionStatusEnum }>,
  ): HeaderCascadePayload {
    if (siblings.length === 0) {
      // Case 1: no siblings.
      return {
        status: ProductionPlanningProductionOrderHeaderStatusEnum.PENDING,
        startDate: null,
        endDate: null,
      };
    }

    const statuses = new Set(siblings.map((sibling) => sibling.status));

    if (statuses.has(ProductionPlanningProductionOrderPositionStatusEnum.IN_PROGRESS)) {
      // Case 5: ≥1 IN_PROGRESS.
      return {
        status: ProductionPlanningProductionOrderHeaderStatusEnum.IN_PROGRESS,
        endDate: null,
      };
    }

    if (statuses.has(ProductionPlanningProductionOrderPositionStatusEnum.ON_HOLD)) {
      // Case 6: ≥1 ON_HOLD (no IN_PROGRESS).
      return {
        status: ProductionPlanningProductionOrderHeaderStatusEnum.ON_HOLD,
        endDate: null,
      };
    }

    const hasDone = statuses.has(ProductionPlanningProductionOrderPositionStatusEnum.DONE);
    const hasPending = statuses.has(ProductionPlanningProductionOrderPositionStatusEnum.PENDING);

    if (hasDone && hasPending) {
      // Case 4: DONE + PENDING (no IN_PROGRESS, no ON_HOLD).
      return {
        status: ProductionPlanningProductionOrderHeaderStatusEnum.ON_HOLD,
        endDate: null,
      };
    }

    if (hasDone) {
      // Case 2: every sibling DONE.
      return {
        status: ProductionPlanningProductionOrderHeaderStatusEnum.DONE,
        endDate: new Date().toISOString(),
      };
    }

    // Case 3: every sibling PENDING.
    return {
      status: ProductionPlanningProductionOrderHeaderStatusEnum.PENDING,
      startDate: null,
      endDate: null,
    };
  }
}
