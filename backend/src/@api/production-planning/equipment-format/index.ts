/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-format.aurora.yaml
 */
// 1 - export DTOs
export { ProductionPlanningCreateEquipmentFormatDto } from './dto/production-planning-create-equipment-format.dto';
export { ProductionPlanningEquipmentFormatDto } from './dto/production-planning-equipment-format.dto';
export { ProductionPlanningUpdateEquipmentFormatByIdDto } from './dto/production-planning-update-equipment-format-by-id.dto';
export { ProductionPlanningUpdateEquipmentFormatsDto } from './dto/production-planning-update-equipment-formats.dto';

// 2 - export controllers
export {
  ProductionPlanningCreateEquipmentFormatController,
  ProductionPlanningDeleteEquipmentFormatByIdController,
  ProductionPlanningFindEquipmentFormatByIdController,
  ProductionPlanningFindEquipmentFormatController,
  ProductionPlanningGetEquipmentFormatsController,
  ProductionPlanningPaginateEquipmentFormatsController,
  ProductionPlanningUpdateEquipmentFormatByIdController,
};

// 3 - export resolvers
export {
  ProductionPlanningCreateEquipmentFormatResolver,
  ProductionPlanningDeleteEquipmentFormatByIdResolver,
  ProductionPlanningFindEquipmentFormatByIdResolver,
  ProductionPlanningFindEquipmentFormatResolver,
  ProductionPlanningGetEquipmentFormatsResolver,
  ProductionPlanningPaginateEquipmentFormatsResolver,
  ProductionPlanningUpdateEquipmentFormatByIdResolver,
};

// 4 - import controllers
import { ProductionPlanningCreateEquipmentFormatController } from './controllers/production-planning-create-equipment-format.controller';
import { ProductionPlanningDeleteEquipmentFormatByIdController } from './controllers/production-planning-delete-equipment-format-by-id.controller';
import { ProductionPlanningFindEquipmentFormatByIdController } from './controllers/production-planning-find-equipment-format-by-id.controller';
import { ProductionPlanningFindEquipmentFormatController } from './controllers/production-planning-find-equipment-format.controller';
import { ProductionPlanningGetEquipmentFormatsController } from './controllers/production-planning-get-equipment-formats.controller';
import { ProductionPlanningPaginateEquipmentFormatsController } from './controllers/production-planning-paginate-equipment-formats.controller';
import { ProductionPlanningUpdateEquipmentFormatByIdController } from './controllers/production-planning-update-equipment-format-by-id.controller';

// 5 - import resolvers
import { ProductionPlanningCreateEquipmentFormatResolver } from './resolvers/production-planning-create-equipment-format.resolver';
import { ProductionPlanningDeleteEquipmentFormatByIdResolver } from './resolvers/production-planning-delete-equipment-format-by-id.resolver';
import { ProductionPlanningFindEquipmentFormatByIdResolver } from './resolvers/production-planning-find-equipment-format-by-id.resolver';
import { ProductionPlanningFindEquipmentFormatResolver } from './resolvers/production-planning-find-equipment-format.resolver';
import { ProductionPlanningGetEquipmentFormatsResolver } from './resolvers/production-planning-get-equipment-formats.resolver';
import { ProductionPlanningPaginateEquipmentFormatsResolver } from './resolvers/production-planning-paginate-equipment-formats.resolver';
import { ProductionPlanningUpdateEquipmentFormatByIdResolver } from './resolvers/production-planning-update-equipment-format-by-id.resolver';

export const ProductionPlanningEquipmentFormatApiControllers = [
  ProductionPlanningCreateEquipmentFormatController,
  ProductionPlanningPaginateEquipmentFormatsController,
  ProductionPlanningGetEquipmentFormatsController,
  ProductionPlanningFindEquipmentFormatByIdController,
  ProductionPlanningFindEquipmentFormatController,
  ProductionPlanningUpdateEquipmentFormatByIdController,
  ProductionPlanningDeleteEquipmentFormatByIdController,
];

export const ProductionPlanningEquipmentFormatApiResolvers = [
  ProductionPlanningCreateEquipmentFormatResolver,
  ProductionPlanningPaginateEquipmentFormatsResolver,
  ProductionPlanningGetEquipmentFormatsResolver,
  ProductionPlanningFindEquipmentFormatByIdResolver,
  ProductionPlanningFindEquipmentFormatResolver,
  ProductionPlanningUpdateEquipmentFormatByIdResolver,
  ProductionPlanningDeleteEquipmentFormatByIdResolver,
];
