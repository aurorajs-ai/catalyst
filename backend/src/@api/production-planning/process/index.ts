/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/process.module.yaml
 */
// 1 - export DTOs
export { ProductionPlanningCreateProcessDto } from './dto/production-planning-create-process.dto.js';
export { ProductionPlanningProcessDto } from './dto/production-planning-process.dto.js';
export { ProductionPlanningUpdateProcessByIdDto } from './dto/production-planning-update-process-by-id.dto.js';
export { ProductionPlanningUpdateProcessesDto } from './dto/production-planning-update-processes.dto.js';

// 2 - export controllers
export {
  ProductionPlanningCreateProcessController,
  ProductionPlanningCreateProcessesController,
  ProductionPlanningDeleteProcessByIdController,
  ProductionPlanningFindProcessByIdController,
  ProductionPlanningFindProcessController,
  ProductionPlanningGetProcessesController,
  ProductionPlanningPaginateProcessesController,
  ProductionPlanningUpdateProcessByIdController,
};

// 3 - export resolvers
export {
  ProductionPlanningCreateProcessesResolver,
  ProductionPlanningCreateProcessResolver,
  ProductionPlanningDeleteProcessByIdResolver,
  ProductionPlanningFindProcessByIdResolver,
  ProductionPlanningFindProcessResolver,
  ProductionPlanningGetProcessesResolver,
  ProductionPlanningPaginateProcessesResolver,
  ProductionPlanningUpdateProcessByIdResolver,
};

// 4 - import controllers
import { ProductionPlanningCreateProcessController } from './controllers/production-planning-create-process.controller.js';
import { ProductionPlanningCreateProcessesController } from './controllers/production-planning-create-processes.controller.js';
import { ProductionPlanningDeleteProcessByIdController } from './controllers/production-planning-delete-process-by-id.controller.js';
import { ProductionPlanningFindProcessByIdController } from './controllers/production-planning-find-process-by-id.controller.js';
import { ProductionPlanningFindProcessController } from './controllers/production-planning-find-process.controller.js';
import { ProductionPlanningGetProcessesController } from './controllers/production-planning-get-processes.controller.js';
import { ProductionPlanningPaginateProcessesController } from './controllers/production-planning-paginate-processes.controller.js';
import { ProductionPlanningUpdateProcessByIdController } from './controllers/production-planning-update-process-by-id.controller.js';

// 5 - import resolvers
import { ProductionPlanningCreateProcessResolver } from './resolvers/production-planning-create-process.resolver.js';
import { ProductionPlanningCreateProcessesResolver } from './resolvers/production-planning-create-processes.resolver.js';
import { ProductionPlanningDeleteProcessByIdResolver } from './resolvers/production-planning-delete-process-by-id.resolver.js';
import { ProductionPlanningFindProcessByIdResolver } from './resolvers/production-planning-find-process-by-id.resolver.js';
import { ProductionPlanningFindProcessResolver } from './resolvers/production-planning-find-process.resolver.js';
import { ProductionPlanningGetProcessesResolver } from './resolvers/production-planning-get-processes.resolver.js';
import { ProductionPlanningPaginateProcessesResolver } from './resolvers/production-planning-paginate-processes.resolver.js';
import { ProductionPlanningUpdateProcessByIdResolver } from './resolvers/production-planning-update-process-by-id.resolver.js';

export const ProductionPlanningProcessApiControllers = [
  ProductionPlanningCreateProcessController,
  ProductionPlanningCreateProcessesController,
  ProductionPlanningPaginateProcessesController,
  ProductionPlanningGetProcessesController,
  ProductionPlanningFindProcessByIdController,
  ProductionPlanningFindProcessController,
  ProductionPlanningUpdateProcessByIdController,
  ProductionPlanningDeleteProcessByIdController,
];

export const ProductionPlanningProcessApiResolvers = [
  ProductionPlanningCreateProcessResolver,
  ProductionPlanningCreateProcessesResolver,
  ProductionPlanningPaginateProcessesResolver,
  ProductionPlanningGetProcessesResolver,
  ProductionPlanningFindProcessByIdResolver,
  ProductionPlanningFindProcessResolver,
  ProductionPlanningUpdateProcessByIdResolver,
  ProductionPlanningDeleteProcessByIdResolver,
];
