/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/process.aurora.yaml
 */
// 1 - export DTOs
export { ProductionPlanningCreateProcessDto } from './dto/production-planning-create-process.dto';
export { ProductionPlanningProcessDto } from './dto/production-planning-process.dto';
export { ProductionPlanningUpdateProcessByIdDto } from './dto/production-planning-update-process-by-id.dto';
export { ProductionPlanningUpdateProcessesDto } from './dto/production-planning-update-processes.dto';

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
import { ProductionPlanningCreateProcessController } from './controllers/production-planning-create-process.controller';
import { ProductionPlanningCreateProcessesController } from './controllers/production-planning-create-processes.controller';
import { ProductionPlanningDeleteProcessByIdController } from './controllers/production-planning-delete-process-by-id.controller';
import { ProductionPlanningFindProcessByIdController } from './controllers/production-planning-find-process-by-id.controller';
import { ProductionPlanningFindProcessController } from './controllers/production-planning-find-process.controller';
import { ProductionPlanningGetProcessesController } from './controllers/production-planning-get-processes.controller';
import { ProductionPlanningPaginateProcessesController } from './controllers/production-planning-paginate-processes.controller';
import { ProductionPlanningUpdateProcessByIdController } from './controllers/production-planning-update-process-by-id.controller';

// 5 - import resolvers
import { ProductionPlanningCreateProcessResolver } from './resolvers/production-planning-create-process.resolver';
import { ProductionPlanningCreateProcessesResolver } from './resolvers/production-planning-create-processes.resolver';
import { ProductionPlanningDeleteProcessByIdResolver } from './resolvers/production-planning-delete-process-by-id.resolver';
import { ProductionPlanningFindProcessByIdResolver } from './resolvers/production-planning-find-process-by-id.resolver';
import { ProductionPlanningFindProcessResolver } from './resolvers/production-planning-find-process.resolver';
import { ProductionPlanningGetProcessesResolver } from './resolvers/production-planning-get-processes.resolver';
import { ProductionPlanningPaginateProcessesResolver } from './resolvers/production-planning-paginate-processes.resolver';
import { ProductionPlanningUpdateProcessByIdResolver } from './resolvers/production-planning-update-process-by-id.resolver';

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
