/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code.aurora.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { AutomationDrizzleRulesEngineDestinationCodeRepository } from './infrastructure/drizzle/automation-drizzle-rules-engine-destination-code.repository.js';
export { automationRulesEngineDestinationCodeTable } from './infrastructure/drizzle/automation-drizzle-rules-engine-destination-code.schema.js';

// 3 - import services
import { AutomationCreateRulesEngineDestinationCodeService } from './application/create/automation-create-rules-engine-destination-code.service.js';
import { AutomationCreateRulesEngineDestinationCodesService } from './application/create/automation-create-rules-engine-destination-codes.service.js';
import { AutomationDeleteRulesEngineDestinationCodeByIdService } from './application/delete/automation-delete-rules-engine-destination-code-by-id.service.js';
import { AutomationDeleteRulesEngineDestinationCodesService } from './application/delete/automation-delete-rules-engine-destination-codes.service.js';
import { AutomationFindRulesEngineDestinationCodeByIdService } from './application/find/automation-find-rules-engine-destination-code-by-id.service.js';
import { AutomationFindRulesEngineDestinationCodeService } from './application/find/automation-find-rules-engine-destination-code.service.js';
import { AutomationGetRulesEngineDestinationCodesService } from './application/get/automation-get-rules-engine-destination-codes.service.js';
import { AutomationPaginateRulesEngineDestinationCodesService } from './application/paginate/automation-paginate-rules-engine-destination-codes.service.js';
import { AutomationUpdateRulesEngineDestinationCodeByIdService } from './application/update/automation-update-rules-engine-destination-code-by-id.service.js';
import { AutomationUpdateRulesEngineDestinationCodesService } from './application/update/automation-update-rules-engine-destination-codes.service.js';
import { AutomationUpsertRulesEngineDestinationCodeService } from './application/upsert/automation-upsert-rules-engine-destination-code.service.js';

// 4 - import handlers
import { AutomationCreateRulesEngineDestinationCodeHandler } from './application/create/automation-create-rules-engine-destination-code.handler.js';
import { AutomationCreateRulesEngineDestinationCodesHandler } from './application/create/automation-create-rules-engine-destination-codes.handler.js';
import { AutomationDeleteRulesEngineDestinationCodeByIdHandler } from './application/delete/automation-delete-rules-engine-destination-code-by-id.handler.js';
import { AutomationDeleteRulesEngineDestinationCodesHandler } from './application/delete/automation-delete-rules-engine-destination-codes.handler.js';
import { AutomationFindRulesEngineDestinationCodeByIdHandler } from './application/find/automation-find-rules-engine-destination-code-by-id.handler.js';
import { AutomationFindRulesEngineDestinationCodeHandler } from './application/find/automation-find-rules-engine-destination-code.handler.js';
import { AutomationGetRulesEngineDestinationCodesHandler } from './application/get/automation-get-rules-engine-destination-codes.handler.js';
import { AutomationPaginateRulesEngineDestinationCodesHandler } from './application/paginate/automation-paginate-rules-engine-destination-codes.handler.js';
import { AutomationUpdateRulesEngineDestinationCodeByIdHandler } from './application/update/automation-update-rules-engine-destination-code-by-id.handler.js';
import { AutomationUpdateRulesEngineDestinationCodesHandler } from './application/update/automation-update-rules-engine-destination-codes.handler.js';
import { AutomationUpsertRulesEngineDestinationCodeHandler } from './application/upsert/automation-upsert-rules-engine-destination-code.handler.js';

// 5 - export services
export {
  AutomationCreateRulesEngineDestinationCodeService,
  AutomationCreateRulesEngineDestinationCodesService,
  AutomationDeleteRulesEngineDestinationCodeByIdService,
  AutomationDeleteRulesEngineDestinationCodesService,
  AutomationFindRulesEngineDestinationCodeByIdService,
  AutomationFindRulesEngineDestinationCodeService,
  AutomationGetRulesEngineDestinationCodesService,
  AutomationPaginateRulesEngineDestinationCodesService,
  AutomationUpdateRulesEngineDestinationCodeByIdService,
  AutomationUpdateRulesEngineDestinationCodesService,
  AutomationUpsertRulesEngineDestinationCodeService,
};

// 6 - export handlers
export {
  AutomationCreateRulesEngineDestinationCodeHandler,
  AutomationCreateRulesEngineDestinationCodesHandler,
  AutomationDeleteRulesEngineDestinationCodeByIdHandler,
  AutomationDeleteRulesEngineDestinationCodesHandler,
  AutomationFindRulesEngineDestinationCodeByIdHandler,
  AutomationFindRulesEngineDestinationCodeHandler,
  AutomationGetRulesEngineDestinationCodesHandler,
  AutomationPaginateRulesEngineDestinationCodesHandler,
  AutomationUpdateRulesEngineDestinationCodeByIdHandler,
  AutomationUpdateRulesEngineDestinationCodesHandler,
  AutomationUpsertRulesEngineDestinationCodeHandler,
};

export const AutomationRulesEngineDestinationCodeHandlers = [
  AutomationCreateRulesEngineDestinationCodeHandler,
  AutomationCreateRulesEngineDestinationCodesHandler,
  AutomationPaginateRulesEngineDestinationCodesHandler,
  AutomationGetRulesEngineDestinationCodesHandler,
  AutomationFindRulesEngineDestinationCodeByIdHandler,
  AutomationFindRulesEngineDestinationCodeHandler,
  AutomationUpdateRulesEngineDestinationCodeByIdHandler,
  AutomationUpdateRulesEngineDestinationCodesHandler,
  AutomationUpsertRulesEngineDestinationCodeHandler,
  AutomationDeleteRulesEngineDestinationCodeByIdHandler,
  AutomationDeleteRulesEngineDestinationCodesHandler,
];

export const AutomationRulesEngineDestinationCodeServices = [
  AutomationCreateRulesEngineDestinationCodeService,
  AutomationCreateRulesEngineDestinationCodesService,
  AutomationPaginateRulesEngineDestinationCodesService,
  AutomationGetRulesEngineDestinationCodesService,
  AutomationFindRulesEngineDestinationCodeService,
  AutomationFindRulesEngineDestinationCodeByIdService,
  AutomationUpdateRulesEngineDestinationCodeByIdService,
  AutomationUpdateRulesEngineDestinationCodesService,
  AutomationUpsertRulesEngineDestinationCodeService,
  AutomationDeleteRulesEngineDestinationCodeByIdService,
  AutomationDeleteRulesEngineDestinationCodesService,
];
