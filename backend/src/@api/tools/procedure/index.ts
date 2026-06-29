/**
 * @aurora-catalyst-generated
 * @source cliter/tools/procedure.aurora.yaml
 */
// 1 - export DTOs
export { ToolsCreateProcedureDto } from './dto/tools-create-procedure.dto';
export { ToolsProcedureDto } from './dto/tools-procedure.dto';
export { ToolsUpdateProcedureByIdDto } from './dto/tools-update-procedure-by-id.dto';
export { ToolsUpdateProceduresDto } from './dto/tools-update-procedures.dto';

// 2 - export controllers
export {
  ToolsCheckScriptProcedureController,
  ToolsCreateProcedureController,
  ToolsCreateProceduresController,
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
  ToolsCreateProcedureResolver,
  ToolsCreateProceduresResolver,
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
import { ToolsCheckScriptProcedureController } from './controllers/tools-check-script-procedure.controller';
import { ToolsCreateProcedureController } from './controllers/tools-create-procedure.controller';
import { ToolsCreateProceduresController } from './controllers/tools-create-procedures.controller';
import { ToolsDeleteProcedureByIdController } from './controllers/tools-delete-procedure-by-id.controller';
import { ToolsDeleteProceduresController } from './controllers/tools-delete-procedures.controller';
import { ToolsDownScriptProcedureController } from './controllers/tools-down-script-procedure.controller';
import { ToolsFindProcedureByIdController } from './controllers/tools-find-procedure-by-id.controller';
import { ToolsFindProcedureController } from './controllers/tools-find-procedure.controller';
import { ToolsGetProceduresController } from './controllers/tools-get-procedures.controller';
import { ToolsPaginateProceduresController } from './controllers/tools-paginate-procedures.controller';
import { ToolsRunScriptsProcedureController } from './controllers/tools-run-scripts-procedure.controller';
import { ToolsUpScriptProcedureController } from './controllers/tools-up-script-procedure.controller';
import { ToolsUpdateProcedureByIdController } from './controllers/tools-update-procedure-by-id.controller';
import { ToolsUpdateProceduresController } from './controllers/tools-update-procedures.controller';

// 5 - import resolvers
import { ToolsCheckScriptProcedureResolver } from './resolvers/tools-check-script-procedure.resolver';
import { ToolsCreateProcedureResolver } from './resolvers/tools-create-procedure.resolver';
import { ToolsCreateProceduresResolver } from './resolvers/tools-create-procedures.resolver';
import { ToolsDeleteProcedureByIdResolver } from './resolvers/tools-delete-procedure-by-id.resolver';
import { ToolsDeleteProceduresResolver } from './resolvers/tools-delete-procedures.resolver';
import { ToolsDownScriptProcedureResolver } from './resolvers/tools-down-script-procedure.resolver';
import { ToolsFindProcedureByIdResolver } from './resolvers/tools-find-procedure-by-id.resolver';
import { ToolsFindProcedureResolver } from './resolvers/tools-find-procedure.resolver';
import { ToolsGetProceduresResolver } from './resolvers/tools-get-procedures.resolver';
import { ToolsPaginateProceduresResolver } from './resolvers/tools-paginate-procedures.resolver';
import { ToolsRunScriptsProcedureResolver } from './resolvers/tools-run-scripts-procedure.resolver';
import { ToolsUpScriptProcedureResolver } from './resolvers/tools-up-script-procedure.resolver';
import { ToolsUpdateProcedureByIdResolver } from './resolvers/tools-update-procedure-by-id.resolver';
import { ToolsUpdateProceduresResolver } from './resolvers/tools-update-procedures.resolver';

export const ToolsProcedureApiControllers = [
  // create excluded — procedures are file-born; no legitimate API-create path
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
  // create excluded — procedures are file-born; no legitimate API-create path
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
