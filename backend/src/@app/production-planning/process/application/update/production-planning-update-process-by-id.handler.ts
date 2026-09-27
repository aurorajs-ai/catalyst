/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/process.aurora.yaml
 */
import {
  ProductionPlanningProcess,
  ProductionPlanningUpdateProcessByIdInput,
} from '@api/graphql.js';
// #region AI customizations
import { ProductionPlanningFindEquipmentProcessService } from '@app/production-planning/equipment-process/index.js';
// #endregion
import { ProductionPlanningFindProcessByIdService } from '@app/production-planning/process/application/find/production-planning-find-process-by-id.service.js';
import { ProductionPlanningUpdateProcessByIdService } from '@app/production-planning/process/application/update/production-planning-update-process-by-id.service.js';
import { ProductionPlanningProcessFieldSchema } from '@app/production-planning/process/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { BadRequestException, HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ProductionPlanningUpdateProcessByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: ProductionPlanningUpdateProcessByIdService,
    private readonly findByIdService: ProductionPlanningFindProcessByIdService,
    // #region AI customizations
    private readonly findEquipmentProcessService: ProductionPlanningFindEquipmentProcessService,
    // #endregion
  ) {}

  @EmitEvent('productionPlanning.process.updated')
  @ApplySchema({ schema: ProductionPlanningProcessFieldSchema, operation: 'update' })
  async main(
    payload: ProductionPlanningUpdateProcessByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningProcess> {
    const process = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!process) {
      throw new NotFoundException(`ProductionPlanningProcess with id: ${payload.id}, not found`);
    }

    // #region AI customizations
    // @rule BR-PROD-EQUIPMENT-002 — only the true→false TRANSITION is guarded.
    // A process already isEquipmentRequired=false stays editable even when
    // legacy invalid assignments exist (otherwise those rows become
    // uneditable — see cliter/production-planning/business-rules/equipment.md).
    if (payload.isEquipmentRequired === false && process.isEquipmentRequired === true) {
      const assignedEquipment = await this.findEquipmentProcessService.main({
        where: { processId: { eq: payload.id } },
        limit: 1,
      });

      if (assignedEquipment) {
        throw new BadRequestException({
          statusCode: HttpStatus.BAD_REQUEST,
          message: `ProductionPlanningProcess with id: ${payload.id} cannot set isEquipmentRequired to false while assigned to at least one Equipment`,
          translation: 'production-planning.error.processEquipmentRequiredInUse',
        });
      }
    }
    // #endregion

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, process);
    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
