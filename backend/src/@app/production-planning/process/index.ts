/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/process.aurora.yaml
 */
// 1 - export domain
export * from './domain';

// 2 - export infrastructure
export { ProductionPlanningDrizzleProcessRepository } from './infrastructure/drizzle/production-planning-drizzle-process.repository';
export { productionPlanningProcessTable } from './infrastructure/drizzle/production-planning-drizzle-process.schema';

// 3 - import services
import { ProductionPlanningCreateProcessService } from './application/create/production-planning-create-process.service';
import { ProductionPlanningCreateProcessesService } from './application/create/production-planning-create-processes.service';
import { ProductionPlanningDeleteProcessByIdService } from './application/delete/production-planning-delete-process-by-id.service';
import { ProductionPlanningFindProcessByIdService } from './application/find/production-planning-find-process-by-id.service';
import { ProductionPlanningFindProcessService } from './application/find/production-planning-find-process.service';
import { ProductionPlanningGetProcessesService } from './application/get/production-planning-get-processes.service';
import { ProductionPlanningPaginateProcessesService } from './application/paginate/production-planning-paginate-processes.service';
import { ProductionPlanningUpdateProcessByIdService } from './application/update/production-planning-update-process-by-id.service';

// 4 - import handlers
import { ProductionPlanningCreateProcessHandler } from './application/create/production-planning-create-process.handler';
import { ProductionPlanningCreateProcessesHandler } from './application/create/production-planning-create-processes.handler';
import { ProductionPlanningDeleteProcessByIdHandler } from './application/delete/production-planning-delete-process-by-id.handler';
import { ProductionPlanningFindProcessByIdHandler } from './application/find/production-planning-find-process-by-id.handler';
import { ProductionPlanningFindProcessHandler } from './application/find/production-planning-find-process.handler';
import { ProductionPlanningGetProcessesHandler } from './application/get/production-planning-get-processes.handler';
import { ProductionPlanningPaginateProcessesHandler } from './application/paginate/production-planning-paginate-processes.handler';
import { ProductionPlanningUpdateProcessByIdHandler } from './application/update/production-planning-update-process-by-id.handler';

// 5 - export services
export {
  ProductionPlanningCreateProcessesService,
  ProductionPlanningCreateProcessService,
  ProductionPlanningDeleteProcessByIdService,
  ProductionPlanningFindProcessByIdService,
  ProductionPlanningFindProcessService,
  ProductionPlanningGetProcessesService,
  ProductionPlanningPaginateProcessesService,
  ProductionPlanningUpdateProcessByIdService,
};

// 6 - export handlers
export {
  ProductionPlanningCreateProcessesHandler,
  ProductionPlanningCreateProcessHandler,
  ProductionPlanningDeleteProcessByIdHandler,
  ProductionPlanningFindProcessByIdHandler,
  ProductionPlanningFindProcessHandler,
  ProductionPlanningGetProcessesHandler,
  ProductionPlanningPaginateProcessesHandler,
  ProductionPlanningUpdateProcessByIdHandler,
};

export const ProductionPlanningProcessHandlers = [
  ProductionPlanningCreateProcessHandler,
  ProductionPlanningCreateProcessesHandler,
  ProductionPlanningPaginateProcessesHandler,
  ProductionPlanningGetProcessesHandler,
  ProductionPlanningFindProcessByIdHandler,
  ProductionPlanningFindProcessHandler,
  ProductionPlanningUpdateProcessByIdHandler,
  ProductionPlanningDeleteProcessByIdHandler,
];

export const ProductionPlanningProcessServices = [
  ProductionPlanningCreateProcessService,
  ProductionPlanningCreateProcessesService,
  ProductionPlanningPaginateProcessesService,
  ProductionPlanningGetProcessesService,
  ProductionPlanningFindProcessService,
  ProductionPlanningFindProcessByIdService,
  ProductionPlanningUpdateProcessByIdService,
  ProductionPlanningDeleteProcessByIdService,
];
