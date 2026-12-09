/**
 * @aurora-catalyst-generated
 * @source blueprint/common/lang.module.yaml
 */
// 1 - export DTOs
export { CommonCreateLangDto } from './dto/common-create-lang.dto.js';
export { CommonLangDto } from './dto/common-lang.dto.js';
export { CommonUpdateLangByIdDto } from './dto/common-update-lang-by-id.dto.js';
export { CommonUpdateLangsDto } from './dto/common-update-langs.dto.js';

// 2 - export controllers
export {
  CommonCreateLangController,
  CommonCreateLangsController,
  CommonDeleteLangByIdController,
  CommonFindLangByIdController,
  CommonFindLangController,
  CommonGetLangsController,
  CommonPaginateLangsController,
  CommonUpdateLangByIdController,
};

// 3 - export resolvers
export {
  CommonCreateLangResolver,
  CommonCreateLangsResolver,
  CommonDeleteLangByIdResolver,
  CommonFindLangByIdResolver,
  CommonFindLangResolver,
  CommonGetLangsResolver,
  CommonPaginateLangsResolver,
  CommonUpdateLangByIdResolver,
};

// 4 - import controllers
import { CommonCreateLangController } from './controllers/common-create-lang.controller.js';
import { CommonCreateLangsController } from './controllers/common-create-langs.controller.js';
import { CommonDeleteLangByIdController } from './controllers/common-delete-lang-by-id.controller.js';
import { CommonFindLangByIdController } from './controllers/common-find-lang-by-id.controller.js';
import { CommonFindLangController } from './controllers/common-find-lang.controller.js';
import { CommonGetLangsController } from './controllers/common-get-langs.controller.js';
import { CommonPaginateLangsController } from './controllers/common-paginate-langs.controller.js';
import { CommonUpdateLangByIdController } from './controllers/common-update-lang-by-id.controller.js';

// 5 - import resolvers
import { CommonCreateLangResolver } from './resolvers/common-create-lang.resolver.js';
import { CommonCreateLangsResolver } from './resolvers/common-create-langs.resolver.js';
import { CommonDeleteLangByIdResolver } from './resolvers/common-delete-lang-by-id.resolver.js';
import { CommonFindLangByIdResolver } from './resolvers/common-find-lang-by-id.resolver.js';
import { CommonFindLangResolver } from './resolvers/common-find-lang.resolver.js';
import { CommonGetLangsResolver } from './resolvers/common-get-langs.resolver.js';
import { CommonPaginateLangsResolver } from './resolvers/common-paginate-langs.resolver.js';
import { CommonUpdateLangByIdResolver } from './resolvers/common-update-lang-by-id.resolver.js';

export const CommonLangApiControllers = [
  CommonCreateLangController,
  CommonCreateLangsController,
  CommonPaginateLangsController,
  CommonGetLangsController,
  CommonFindLangByIdController,
  CommonFindLangController,
  CommonUpdateLangByIdController,
  CommonDeleteLangByIdController,
];

export const CommonLangApiResolvers = [
  CommonCreateLangResolver,
  CommonCreateLangsResolver,
  CommonPaginateLangsResolver,
  CommonGetLangsResolver,
  CommonFindLangByIdResolver,
  CommonFindLangResolver,
  CommonUpdateLangByIdResolver,
  CommonDeleteLangByIdResolver,
];
