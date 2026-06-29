/**
 * @aurora-catalyst-generated
 * @source cliter/tools/procedure.aurora.yaml
 */
// 1 - export domain
export * from './domain';

// 2 - export infrastructure
export { ToolsProcedureModel } from './infrastructure/sequelize/tools-sequelize-procedure.model';
export { ToolsSequelizeProcedureRepository } from './infrastructure/sequelize/tools-sequelize-procedure.repository';

// 3 - export services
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

// 4 - export handlers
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

// 5 - import services
import { ToolsCreateProcedureService } from './application/create/tools-create-procedure.service';
import { ToolsCreateProceduresService } from './application/create/tools-create-procedures.service';
import { ToolsDeleteProcedureByIdService } from './application/delete/tools-delete-procedure-by-id.service';
import { ToolsDeleteProceduresService } from './application/delete/tools-delete-procedures.service';
import { ToolsFindProcedureByIdService } from './application/find/tools-find-procedure-by-id.service';
import { ToolsFindProcedureService } from './application/find/tools-find-procedure.service';
import { ToolsGetProceduresService } from './application/get/tools-get-procedures.service';
import { ToolsPaginateProceduresService } from './application/paginate/tools-paginate-procedures.service';
import { ToolsUpdateProcedureByIdService } from './application/update/tools-update-procedure-by-id.service';
import { ToolsUpdateProceduresService } from './application/update/tools-update-procedures.service';

// 6 - import handlers
import { ToolsCheckScriptProcedureHandler } from './application/check-script/tools-check-script-procedure.handler';
import { ToolsCreateProcedureHandler } from './application/create/tools-create-procedure.handler';
import { ToolsCreateProceduresHandler } from './application/create/tools-create-procedures.handler';
import { ToolsDeleteProcedureByIdHandler } from './application/delete/tools-delete-procedure-by-id.handler';
import { ToolsDeleteProceduresHandler } from './application/delete/tools-delete-procedures.handler';
import { ToolsDownScriptProcedureHandler } from './application/down-script/tools-down-script-procedure.handler';
import { ToolsFindProcedureByIdHandler } from './application/find/tools-find-procedure-by-id.handler';
import { ToolsFindProcedureHandler } from './application/find/tools-find-procedure.handler';
import { ToolsGetProceduresHandler } from './application/get/tools-get-procedures.handler';
import { ToolsPaginateProceduresHandler } from './application/paginate/tools-paginate-procedures.handler';
import { ToolsRunScriptsProcedureHandler } from './application/run-scripts/tools-run-scripts-procedure.handler';
import { ToolsUpScriptProcedureHandler } from './application/up-script/tools-up-script-procedure.handler';
import { ToolsUpdateProcedureByIdHandler } from './application/update/tools-update-procedure-by-id.handler';
import { ToolsUpdateProceduresHandler } from './application/update/tools-update-procedures.handler';

export const ToolsProcedureHandlers = [
  ToolsCreateProcedureHandler,
  ToolsCreateProceduresHandler,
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
  ToolsCreateProcedureService,
  ToolsCreateProceduresService,
  ToolsPaginateProceduresService,
  ToolsGetProceduresService,
  ToolsFindProcedureService,
  ToolsFindProcedureByIdService,
  ToolsUpdateProcedureByIdService,
  ToolsUpdateProceduresService,
  ToolsDeleteProcedureByIdService,
  ToolsDeleteProceduresService,
];
