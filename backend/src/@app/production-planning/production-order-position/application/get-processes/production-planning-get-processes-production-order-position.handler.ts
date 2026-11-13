/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.module.yaml
 */
import {
  ProductionPlanningProcess,
  ProductionPlanningProductionOrderPositionEventStatusEnum,
} from '@api/graphql.js';
import { ProductionPlanningGetProcessesService } from '@app/production-planning/process/index.js';
import { ProductionPlanningFindProductionOrderPositionByIdService } from '@app/production-planning/production-order-position/application/find/production-planning-find-production-order-position-by-id.service.js';
// Deep leaf imports (NOT the aggregate barrel): cross-aggregate barrel imports between
// handlers close a circular require (header <-> position <-> position-event), leaving the
// class undefined at decoration time and crashing NestJS DI at boot.
import { ProductionPlanningGetProductionOrderPositionEventsService } from '@app/production-planning/production-order-position-event/application/get/production-planning-get-production-order-position-events.service.js';
import { PROCESSES_NOT_REQUIRING_PRECEDING_PROCESS } from '@app/production-planning/shared/index.js';
import { Injectable } from '@nestjs/common';

/**
 * Shape of the snapshot embedded in `position.equipments` (jsonb field). Mirrors the
 * `PositionEquipments` block documented in the `description` of the field in
 * `cliter/production-planning/production-order-position.module.yaml`. `Find...ByIdService`
 * returns the raw DTO (not the aggregate), so `equipments` arrives as plain jsonb — no
 * double cast needed (HR-ACL-001): this local type is a narrowing mirror, not a fake ACL.
 */
interface PositionEquipmentProcessSnapshot {
  id: string;
  name: string;
  rowId: number;
  isWeightRequired: boolean;
  isEquipmentRequired: boolean;
}

interface PositionEquipmentSnapshot {
  equipmentId: string;
  equipmentName: string;
  equipmentFormatId: string | null;
  equipmentFormatName: string | null;
  equipmentProcesses: PositionEquipmentProcessSnapshot[];
}

type PositionEquipments = PositionEquipmentSnapshot[];

@Injectable()
export class ProductionPlanningGetProcessesProductionOrderPositionHandler {
  constructor(
    private readonly getProcessesService: ProductionPlanningGetProcessesService,
    private readonly findPositionByIdService: ProductionPlanningFindProductionOrderPositionByIdService,
    private readonly getPositionEventsService: ProductionPlanningGetProductionOrderPositionEventsService,
  ) {}

  /**
   * Returns the processes available to create a new event on the position.
   *
   * Filter variables:
   * - P = constant `PROCESSES_NOT_REQUIRING_PRECEDING_PROCESS`.
   * - N = processes with `isEquipmentRequired = false`.
   * - E = deduplicated union of `position.equipments[*].equipmentProcesses[*].id`
   *       (snapshot embedded in the position's jsonb).
   *
   * Branches:
   * 1. No previous events in {IN_PROGRESS, DONE} → returns only P.
   * 2. Previous events exist and `position.equipments` is null/[]/absent → returns P ∪ N.
   * 3. Previous events exist and `position.equipments` has ≥1 equipment → returns P ∪ N ∪ E.
   *
   * Every branch asks the database for the processes ordered by `name` ascending.
   *
   * @rule BR-PROD-POSITION-006 — Composition of available processes for creating an event,
   * filtered by equipment assigned to the position (successor of derogated BR-PROD-POSITION-002).
   */
  async main(productionOrderPositionId: string): Promise<ProductionPlanningProcess[]> {
    const previousEvents = await this.getPositionEventsService.main({
      where: {
        productionOrderPositionId: { eq: productionOrderPositionId },
        status: {
          in: [
            ProductionPlanningProductionOrderPositionEventStatusEnum.IN_PROGRESS,
            ProductionPlanningProductionOrderPositionEventStatusEnum.DONE,
          ],
        },
      },
      limit: 1,
    });

    if (previousEvents.length === 0) {
      return await this.getProcessesService.main({
        where: { id: { in: PROCESSES_NOT_REQUIRING_PRECEDING_PROCESS } },
        order: [{ field: 'name', dir: 'asc' }],
      });
    }

    const position = await this.findPositionByIdService.main(productionOrderPositionId);

    const equipments = (position?.equipments as PositionEquipments | null | undefined) ?? [];
    const equipmentProcessIds = Array.from(
      new Set(
        equipments.flatMap((equipment) =>
          (equipment.equipmentProcesses ?? []).map((process) => process.id),
        ),
      ),
    );

    const idUnion = Array.from(
      new Set([...PROCESSES_NOT_REQUIRING_PRECEDING_PROCESS, ...equipmentProcessIds]),
    );

    return await this.getProcessesService.main({
      where: {
        or: [{ id: { in: idUnion } }, { isEquipmentRequired: { eq: false } }],
      },
      order: [{ field: 'name', dir: 'asc' }],
    });
  }
}
