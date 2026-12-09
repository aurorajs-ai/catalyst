/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/procedure.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { ToolsDrizzleProcedureRepository } from './infrastructure/drizzle/tools-drizzle-procedure.repository.js';
export { toolsProcedureTable } from './infrastructure/drizzle/tools-drizzle-procedure.schema.js';

// 3 - import services
import { ToolsCreateProcedureService } from './application/create/tools-create-procedure.service.js';
import { ToolsCreateProceduresService } from './application/create/tools-create-procedures.service.js';
import { ToolsDeleteProcedureByIdService } from './application/delete/tools-delete-procedure-by-id.service.js';
import { ToolsDeleteProceduresService } from './application/delete/tools-delete-procedures.service.js';
import { ToolsFindProcedureByIdService } from './application/find/tools-find-procedure-by-id.service.js';
import { ToolsFindProcedureService } from './application/find/tools-find-procedure.service.js';
import { ToolsGetProceduresService } from './application/get/tools-get-procedures.service.js';
import { ToolsPaginateProceduresService } from './application/paginate/tools-paginate-procedures.service.js';
import { ToolsUpdateProcedureByIdService } from './application/update/tools-update-procedure-by-id.service.js';
import { ToolsUpdateProceduresService } from './application/update/tools-update-procedures.service.js';

// 4 - import handlers
import { ToolsCheckScriptProcedureHandler } from './application/check-script/tools-check-script-procedure.handler.js';
import { ToolsCreateProcedureHandler } from './application/create/tools-create-procedure.handler.js';
import { ToolsCreateProceduresHandler } from './application/create/tools-create-procedures.handler.js';
import { ToolsDeleteProcedureByIdHandler } from './application/delete/tools-delete-procedure-by-id.handler.js';
import { ToolsDeleteProceduresHandler } from './application/delete/tools-delete-procedures.handler.js';
import { ToolsDownScriptProcedureHandler } from './application/down-script/tools-down-script-procedure.handler.js';
import { ToolsFindProcedureByIdHandler } from './application/find/tools-find-procedure-by-id.handler.js';
import { ToolsFindProcedureHandler } from './application/find/tools-find-procedure.handler.js';
import { ToolsGetProceduresHandler } from './application/get/tools-get-procedures.handler.js';
import { ToolsPaginateProceduresHandler } from './application/paginate/tools-paginate-procedures.handler.js';
import { ToolsRunScriptsProcedureHandler } from './application/run-scripts/tools-run-scripts-procedure.handler.js';
import { ToolsUpScriptProcedureHandler } from './application/up-script/tools-up-script-procedure.handler.js';
import { ToolsUpdateProcedureByIdHandler } from './application/update/tools-update-procedure-by-id.handler.js';
import { ToolsUpdateProceduresHandler } from './application/update/tools-update-procedures.handler.js';

export const ToolsProcedureHandlers = [
  ToolsPaginateProceduresHandler,
  ToolsGetProceduresHandler,
  ToolsFindProcedureByIdHandler,
  ToolsFindProcedureHandler,
  ToolsUpdateProcedureByIdHandler,
  ToolsUpdateProceduresHandler,
  ToolsDeleteProcedureByIdHandler,
  ToolsDeleteProceduresHandler,
  ToolsUpScriptProcedureHandler,
  ToolsDownScriptProcedureHandler,
  ToolsCheckScriptProcedureHandler,
  ToolsRunScriptsProcedureHandler,
];

export const ToolsProcedureServices = [
  ToolsPaginateProceduresService,
  ToolsGetProceduresService,
  ToolsFindProcedureService,
  ToolsFindProcedureByIdService,
  ToolsUpdateProcedureByIdService,
  ToolsUpdateProceduresService,
  ToolsDeleteProcedureByIdService,
  ToolsDeleteProceduresService,
];
// 5 - export services
export {
  ToolsCreateProcedureService,
  ToolsCreateProceduresService,
  ToolsDeleteProcedureByIdService,
  ToolsDeleteProceduresService,
  ToolsFindProcedureByIdService,
  ToolsFindProcedureService,
  ToolsGetProceduresService,
  ToolsPaginateProceduresService,
  ToolsUpdateProcedureByIdService,
  ToolsUpdateProceduresService,
};

// 6 - export handlers
export {
  ToolsCheckScriptProcedureHandler,
  ToolsCreateProcedureHandler,
  ToolsCreateProceduresHandler,
  ToolsDeleteProcedureByIdHandler,
  ToolsDeleteProceduresHandler,
  ToolsDownScriptProcedureHandler,
  ToolsFindProcedureByIdHandler,
  ToolsFindProcedureHandler,
  ToolsGetProceduresHandler,
  ToolsPaginateProceduresHandler,
  ToolsRunScriptsProcedureHandler,
  ToolsUpdateProcedureByIdHandler,
  ToolsUpdateProceduresHandler,
  ToolsUpScriptProcedureHandler,
};

