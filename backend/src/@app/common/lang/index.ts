/**
 * @aurora-catalyst-generated
 * @source cliter/common/lang.aurora.yaml
 */
// 1 - export domain
export * from './domain';

// 2 - export infrastructure
export { CommonDrizzleLangRepository } from './infrastructure/drizzle/common-drizzle-lang.repository';
export { commonLangTable } from './infrastructure/drizzle/common-drizzle-lang.schema';

// 3 - import services
import { CommonCreateLangService } from './application/create/common-create-lang.service';
import { CommonCreateLangsService } from './application/create/common-create-langs.service';
import { CommonDeleteLangByIdService } from './application/delete/common-delete-lang-by-id.service';
import { CommonFindLangByIdService } from './application/find/common-find-lang-by-id.service';
import { CommonFindLangService } from './application/find/common-find-lang.service';
import { CommonGetLangsService } from './application/get/common-get-langs.service';
import { CommonPaginateLangsService } from './application/paginate/common-paginate-langs.service';
import { CommonUpdateLangByIdService } from './application/update/common-update-lang-by-id.service';

// 4 - import handlers
import { CommonCreateLangHandler } from './application/create/common-create-lang.handler';
import { CommonCreateLangsHandler } from './application/create/common-create-langs.handler';
import { CommonDeleteLangByIdHandler } from './application/delete/common-delete-lang-by-id.handler';
import { CommonFindLangByIdHandler } from './application/find/common-find-lang-by-id.handler';
import { CommonFindLangHandler } from './application/find/common-find-lang.handler';
import { CommonGetLangsHandler } from './application/get/common-get-langs.handler';
import { CommonPaginateLangsHandler } from './application/paginate/common-paginate-langs.handler';
import { CommonUpdateLangByIdHandler } from './application/update/common-update-lang-by-id.handler';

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
