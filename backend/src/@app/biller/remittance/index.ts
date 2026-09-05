/**
 * @aurora-catalyst-generated
 * @source cliter/biller/remittance.aurora.yaml
 */
// 1 - export domain
export * from './domain';

// 2 - export infrastructure
export { BillerDrizzleRemittanceRepository } from './infrastructure/drizzle/biller-drizzle-remittance.repository';
export { billerRemittanceTable } from './infrastructure/drizzle/biller-drizzle-remittance.schema';

// 3 - import services
import { BillerCreateRemittanceService } from './application/create/biller-create-remittance.service';
import { BillerCreateRemittancesService } from './application/create/biller-create-remittances.service';
import { BillerDeleteRemittanceByIdService } from './application/delete/biller-delete-remittance-by-id.service';
import { BillerDeleteRemittancesService } from './application/delete/biller-delete-remittances.service';
import { BillerFindRemittanceByIdService } from './application/find/biller-find-remittance-by-id.service';
import { BillerFindRemittanceService } from './application/find/biller-find-remittance.service';
import { BillerGetRemittancesService } from './application/get/biller-get-remittances.service';
import { BillerPaginateRemittancesService } from './application/paginate/biller-paginate-remittances.service';
import { BillerUpdateRemittanceByIdService } from './application/update/biller-update-remittance-by-id.service';
import { BillerUpdateRemittancesService } from './application/update/biller-update-remittances.service';

// 4 - import handlers
import { BillerCreateRemittanceHandler } from './application/create/biller-create-remittance.handler';
import { BillerCreateRemittancesHandler } from './application/create/biller-create-remittances.handler';
import { BillerDeleteRemittanceByIdHandler } from './application/delete/biller-delete-remittance-by-id.handler';
import { BillerDeleteRemittancesHandler } from './application/delete/biller-delete-remittances.handler';
import { BillerFindRemittanceByIdHandler } from './application/find/biller-find-remittance-by-id.handler';
import { BillerFindRemittanceHandler } from './application/find/biller-find-remittance.handler';
import { BillerGetRemittancesHandler } from './application/get/biller-get-remittances.handler';
import { BillerPaginateRemittancesHandler } from './application/paginate/biller-paginate-remittances.handler';
import { BillerUpdateRemittanceByIdHandler } from './application/update/biller-update-remittance-by-id.handler';
import { BillerUpdateRemittancesHandler } from './application/update/biller-update-remittances.handler';

// 5 - export services
export {
  BillerCreateRemittanceService,
  BillerCreateRemittancesService,
  BillerDeleteRemittanceByIdService,
  BillerDeleteRemittancesService,
  BillerFindRemittanceByIdService,
  BillerFindRemittanceService,
  BillerGetRemittancesService,
  BillerPaginateRemittancesService,
  BillerUpdateRemittanceByIdService,
  BillerUpdateRemittancesService,
};

// 6 - export handlers
export {
  BillerCreateRemittanceHandler,
  BillerCreateRemittancesHandler,
  BillerDeleteRemittanceByIdHandler,
  BillerDeleteRemittancesHandler,
  BillerFindRemittanceByIdHandler,
  BillerFindRemittanceHandler,
  BillerGetRemittancesHandler,
  BillerPaginateRemittancesHandler,
  BillerUpdateRemittanceByIdHandler,
  BillerUpdateRemittancesHandler,
};

export const BillerRemittanceHandlers = [
  BillerCreateRemittanceHandler,
  BillerCreateRemittancesHandler,
  BillerPaginateRemittancesHandler,
  BillerGetRemittancesHandler,
  BillerFindRemittanceByIdHandler,
  BillerFindRemittanceHandler,
  BillerUpdateRemittanceByIdHandler,
  BillerUpdateRemittancesHandler,
  BillerDeleteRemittanceByIdHandler,
  BillerDeleteRemittancesHandler,
];

export const BillerRemittanceServices = [
  BillerCreateRemittanceService,
  BillerCreateRemittancesService,
  BillerPaginateRemittancesService,
  BillerGetRemittancesService,
  BillerFindRemittanceService,
  BillerFindRemittanceByIdService,
  BillerUpdateRemittanceByIdService,
  BillerUpdateRemittancesService,
  BillerDeleteRemittanceByIdService,
  BillerDeleteRemittancesService,
];
