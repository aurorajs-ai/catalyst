/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/procedure.module.yaml
 */
// 1 - export DTOs
export { ToolsCreateProcedureDto } from './dto/tools-create-procedure.dto.js';
export { ToolsProcedureDto } from './dto/tools-procedure.dto.js';
export { ToolsUpdateProcedureByIdDto } from './dto/tools-update-procedure-by-id.dto.js';
export { ToolsUpdateProceduresDto } from './dto/tools-update-procedures.dto.js';

// 2 - export controllers
export {
  ToolsCheckScriptProcedureController,
  ToolsDeleteProcedureByIdController,
  ToolsDeleteProceduresController,
  ToolsDownScriptProcedureController,
  ToolsFindProcedureByIdController,
  ToolsFindProcedureController,
  ToolsGetProceduresController,
  ToolsPaginateProceduresController,
  ToolsRunScriptsProcedureController,
  ToolsUpdateProcedureByIdController,
  ToolsUpdateProceduresController,
  ToolsUpScriptProcedureController,
};

// 3 - export resolvers
export {
  ToolsCheckScriptProcedureResolver,
  ToolsDeleteProcedureByIdResolver,
  ToolsDeleteProceduresResolver,
  ToolsDownScriptProcedureResolver,
  ToolsFindProcedureByIdResolver,
  ToolsFindProcedureResolver,
  ToolsGetProceduresResolver,
  ToolsPaginateProceduresResolver,
  ToolsRunScriptsProcedureResolver,
  ToolsUpdateProcedureByIdResolver,
  ToolsUpdateProceduresResolver,
  ToolsUpScriptProcedureResolver,
};

// 4 - import controllers
import { ToolsCheckScriptProcedureController } from './controllers/tools-check-script-procedure.controller.js';
import { ToolsDeleteProcedureByIdController } from './controllers/tools-delete-procedure-by-id.controller.js';
import { ToolsDeleteProceduresController } from './controllers/tools-delete-procedures.controller.js';
import { ToolsDownScriptProcedureController } from './controllers/tools-down-script-procedure.controller.js';
import { ToolsFindProcedureByIdController } from './controllers/tools-find-procedure-by-id.controller.js';
import { ToolsFindProcedureController } from './controllers/tools-find-procedure.controller.js';
import { ToolsGetProceduresController } from './controllers/tools-get-procedures.controller.js';
import { ToolsPaginateProceduresController } from './controllers/tools-paginate-procedures.controller.js';
import { ToolsRunScriptsProcedureController } from './controllers/tools-run-scripts-procedure.controller.js';
import { ToolsUpScriptProcedureController } from './controllers/tools-up-script-procedure.controller.js';
import { ToolsUpdateProcedureByIdController } from './controllers/tools-update-procedure-by-id.controller.js';
import { ToolsUpdateProceduresController } from './controllers/tools-update-procedures.controller.js';

// 5 - import resolvers
import { ToolsCheckScriptProcedureResolver } from './resolvers/tools-check-script-procedure.resolver.js';
import { ToolsDeleteProcedureByIdResolver } from './resolvers/tools-delete-procedure-by-id.resolver.js';
import { ToolsDeleteProceduresResolver } from './resolvers/tools-delete-procedures.resolver.js';
import { ToolsDownScriptProcedureResolver } from './resolvers/tools-down-script-procedure.resolver.js';
import { ToolsFindProcedureByIdResolver } from './resolvers/tools-find-procedure-by-id.resolver.js';
import { ToolsFindProcedureResolver } from './resolvers/tools-find-procedure.resolver.js';
import { ToolsGetProceduresResolver } from './resolvers/tools-get-procedures.resolver.js';
import { ToolsPaginateProceduresResolver } from './resolvers/tools-paginate-procedures.resolver.js';
import { ToolsRunScriptsProcedureResolver } from './resolvers/tools-run-scripts-procedure.resolver.js';
import { ToolsUpScriptProcedureResolver } from './resolvers/tools-up-script-procedure.resolver.js';
import { ToolsUpdateProcedureByIdResolver } from './resolvers/tools-update-procedure-by-id.resolver.js';
import { ToolsUpdateProceduresResolver } from './resolvers/tools-update-procedures.resolver.js';

export const ToolsProcedureApiControllers = [
  ToolsPaginateProceduresController,
  ToolsGetProceduresController,
  ToolsFindProcedureByIdController,
  ToolsFindProcedureController,
  ToolsUpdateProcedureByIdController,
  ToolsUpdateProceduresController,
  ToolsDeleteProcedureByIdController,
  ToolsDeleteProceduresController,
  ToolsUpScriptProcedureController,
  ToolsDownScriptProcedureController,
  ToolsCheckScriptProcedureController,
  ToolsRunScriptsProcedureController,
];

export const ToolsProcedureApiResolvers = [
  ToolsPaginateProceduresResolver,
  ToolsGetProceduresResolver,
  ToolsFindProcedureByIdResolver,
  ToolsFindProcedureResolver,
  ToolsUpdateProcedureByIdResolver,
  ToolsUpdateProceduresResolver,
  ToolsDeleteProcedureByIdResolver,
  ToolsDeleteProceduresResolver,
  ToolsUpScriptProcedureResolver,
  ToolsDownScriptProcedureResolver,
  ToolsCheckScriptProcedureResolver,
  ToolsRunScriptsProcedureResolver,
];
