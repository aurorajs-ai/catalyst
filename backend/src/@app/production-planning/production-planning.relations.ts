/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning
 */
import { productionPlanningAccountProductionOrderPositionTable } from '@app/production-planning/account-production-order-position';
import { productionPlanningEquipmentTable } from '@app/production-planning/equipment';
import { productionPlanningEquipmentFormatTable } from '@app/production-planning/equipment-format';
import { productionPlanningEquipmentProcessTable } from '@app/production-planning/equipment-process';
import { productionPlanningIssueTypeTable } from '@app/production-planning/issue-type';
import { productionPlanningProcessTable } from '@app/production-planning/process';
import { productionPlanningProductTable } from '@app/production-planning/product';
import { productionPlanningProductionCenterTable } from '@app/production-planning/production-center';
import { productionPlanningProductionOrderHeaderTable } from '@app/production-planning/production-order-header';
import { productionPlanningProductionOrderPositionTable } from '@app/production-planning/production-order-position';
import { productionPlanningProductionOrderPositionEventTable } from '@app/production-planning/production-order-position-event';
import { productionPlanningRoomTable } from '@app/production-planning/room';
import { defineRelations } from 'drizzle-orm';

export const productionPlanningSchema = {
  productionPlanningProductionCenter: productionPlanningProductionCenterTable,
  productionPlanningRoom: productionPlanningRoomTable,
  productionPlanningProduct: productionPlanningProductTable,
  productionPlanningProcess: productionPlanningProcessTable,
  productionPlanningIssueType: productionPlanningIssueTypeTable,
  productionPlanningEquipment: productionPlanningEquipmentTable,
  productionPlanningEquipmentFormat: productionPlanningEquipmentFormatTable,
  productionPlanningProductionOrderHeader: productionPlanningProductionOrderHeaderTable,
  productionPlanningProductionOrderPosition: productionPlanningProductionOrderPositionTable,
  productionPlanningAccountProductionOrderPosition:
    productionPlanningAccountProductionOrderPositionTable,
  productionPlanningProductionOrderPositionEvent:
    productionPlanningProductionOrderPositionEventTable,
  productionPlanningEquipmentProcess: productionPlanningEquipmentProcessTable,
};

export const productionPlanningRelations = defineRelations(productionPlanningSchema, (r) => ({
  productionPlanningProductionCenter: {},
  productionPlanningRoom: {
    productionCenter: r.one.productionPlanningProductionCenter({
      from: r.productionPlanningRoom.productionCenterId,
      to: r.productionPlanningProductionCenter.id,
    }),
  },
  productionPlanningProduct: {},
  productionPlanningProcess: {},
  productionPlanningIssueType: {},
  productionPlanningEquipment: {
    processes: r.many.productionPlanningProcess({
      from: r.productionPlanningEquipment.id.through(
        r.productionPlanningEquipmentProcess.equipmentId,
      ),
      to: r.productionPlanningProcess.id.through(r.productionPlanningEquipmentProcess.processId),
    }),
    productionCenter: r.one.productionPlanningProductionCenter({
      from: r.productionPlanningEquipment.productionCenterId,
      to: r.productionPlanningProductionCenter.id,
    }),
    room: r.one.productionPlanningRoom({
      from: r.productionPlanningEquipment.roomId,
      to: r.productionPlanningRoom.id,
    }),
    equipmentFormats: r.many.productionPlanningEquipmentFormat({
      from: r.productionPlanningEquipment.id,
      to: r.productionPlanningEquipmentFormat.equipmentId,
    }),
  },
  productionPlanningEquipmentFormat: {
    equipment: r.one.productionPlanningEquipment({
      from: r.productionPlanningEquipmentFormat.equipmentId,
      to: r.productionPlanningEquipment.id,
    }),
  },
  productionPlanningProductionOrderHeader: {
    productionCenter: r.one.productionPlanningProductionCenter({
      from: r.productionPlanningProductionOrderHeader.productionCenterId,
      to: r.productionPlanningProductionCenter.id,
    }),
    product: r.one.productionPlanningProduct({
      from: r.productionPlanningProductionOrderHeader.productId,
      to: r.productionPlanningProduct.id,
    }),
    positions: r.many.productionPlanningProductionOrderPosition(),
  },
  productionPlanningProductionOrderPosition: {
    productionOrderHeader: r.one.productionPlanningProductionOrderHeader({
      from: r.productionPlanningProductionOrderPosition.productionOrderHeaderId,
      to: r.productionPlanningProductionOrderHeader.id,
    }),
    events: r.many.productionPlanningProductionOrderPositionEvent({
      from: r.productionPlanningProductionOrderPosition.id,
      to: r.productionPlanningProductionOrderPositionEvent.productionOrderPositionId,
    }),
  },
  productionPlanningAccountProductionOrderPosition: {
    productionOrderPosition: r.one.productionPlanningProductionOrderPosition({
      from: r.productionPlanningAccountProductionOrderPosition.productionOrderPositionId,
      to: r.productionPlanningProductionOrderPosition.id,
    }),
  },
  productionPlanningProductionOrderPositionEvent: {
    productionOrderPosition: r.one.productionPlanningProductionOrderPosition({
      from: r.productionPlanningProductionOrderPositionEvent.productionOrderPositionId,
      to: r.productionPlanningProductionOrderPosition.id,
    }),
    process: r.one.productionPlanningProcess({
      from: r.productionPlanningProductionOrderPositionEvent.processId,
      to: r.productionPlanningProcess.id,
    }),
    room: r.one.productionPlanningRoom({
      from: r.productionPlanningProductionOrderPositionEvent.roomId,
      to: r.productionPlanningRoom.id,
    }),
    equipment: r.one.productionPlanningEquipment({
      from: r.productionPlanningProductionOrderPositionEvent.equipmentId,
      to: r.productionPlanningEquipment.id,
    }),
    issueType: r.one.productionPlanningIssueType({
      from: r.productionPlanningProductionOrderPositionEvent.issueTypeId,
      to: r.productionPlanningIssueType.id,
    }),
  },
  productionPlanningEquipmentProcess: {
    equipment: r.one.productionPlanningEquipment({
      from: r.productionPlanningEquipmentProcess.equipmentId,
      to: r.productionPlanningEquipment.id,
    }),
    process: r.one.productionPlanningProcess({
      from: r.productionPlanningEquipmentProcess.processId,
      to: r.productionPlanningProcess.id,
    }),
  },
}));
