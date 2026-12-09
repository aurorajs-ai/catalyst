/**
 * @aurora-catalyst-generated
 * @source blueprint/common/lang.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { CommonDrizzleLangRepository } from './infrastructure/drizzle/common-drizzle-lang.repository.js';
export { commonLangTable } from './infrastructure/drizzle/common-drizzle-lang.schema.js';

// 2b - export framework port adapters (D2, change centralize-langs).
// Available capability: NOT bound in @config/lang/lang.providers.ts yet.
export { CommonGetFallbackLangFromTableService } from './infrastructure/common-get-fallback-lang-from-table.service.js';
export { CommonGetLangsFromTableService } from './infrastructure/common-get-langs-from-table.service.js';

// 3 - import services
import { CommonCreateLangService } from './application/create/common-create-lang.service.js';
import { CommonCreateLangsService } from './application/create/common-create-langs.service.js';
import { CommonDeleteLangByIdService } from './application/delete/common-delete-lang-by-id.service.js';
import { CommonFindLangByIdService } from './application/find/common-find-lang-by-id.service.js';
import { CommonFindLangService } from './application/find/common-find-lang.service.js';
import { CommonGetLangsService } from './application/get/common-get-langs.service.js';
import { CommonPaginateLangsService } from './application/paginate/common-paginate-langs.service.js';
import { CommonUpdateLangByIdService } from './application/update/common-update-lang-by-id.service.js';

// 4 - import handlers
import { CommonCreateLangHandler } from './application/create/common-create-lang.handler.js';
import { CommonCreateLangsHandler } from './application/create/common-create-langs.handler.js';
import { CommonDeleteLangByIdHandler } from './application/delete/common-delete-lang-by-id.handler.js';
import { CommonFindLangByIdHandler } from './application/find/common-find-lang-by-id.handler.js';
import { CommonFindLangHandler } from './application/find/common-find-lang.handler.js';
import { CommonGetLangsHandler } from './application/get/common-get-langs.handler.js';
import { CommonPaginateLangsHandler } from './application/paginate/common-paginate-langs.handler.js';
import { CommonUpdateLangByIdHandler } from './application/update/common-update-lang-by-id.handler.js';

// 5 - export services
export {
  CommonCreateLangService,
  CommonCreateLangsService,
  CommonDeleteLangByIdService,
  CommonFindLangByIdService,
  CommonFindLangService,
  CommonGetLangsService,
  CommonPaginateLangsService,
  CommonUpdateLangByIdService,
};

// 6 - export handlers
export {
  CommonCreateLangHandler,
  CommonCreateLangsHandler,
  CommonDeleteLangByIdHandler,
  CommonFindLangByIdHandler,
  CommonFindLangHandler,
  CommonGetLangsHandler,
  CommonPaginateLangsHandler,
  CommonUpdateLangByIdHandler,
};

export const CommonLangHandlers = [
  CommonCreateLangHandler,
  CommonCreateLangsHandler,
  CommonPaginateLangsHandler,
  CommonGetLangsHandler,
  CommonFindLangByIdHandler,
  CommonFindLangHandler,
  CommonUpdateLangByIdHandler,
  CommonDeleteLangByIdHandler,
];

export const CommonLangServices = [
  CommonCreateLangService,
  CommonCreateLangsService,
  CommonPaginateLangsService,
  CommonGetLangsService,
  CommonFindLangService,
  CommonFindLangByIdService,
  CommonUpdateLangByIdService,
  CommonDeleteLangByIdService,
];
