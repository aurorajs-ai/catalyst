/**
 * @aurora-catalyst-generated
 * @source cliter/common/lang.aurora.yaml
 */
// 1 - export DTOs
export { CommonCreateLangDto } from './dto/common-create-lang.dto';
export { CommonLangDto } from './dto/common-lang.dto';
export { CommonUpdateLangByIdDto } from './dto/common-update-lang-by-id.dto';
export { CommonUpdateLangsDto } from './dto/common-update-langs.dto';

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
import { CommonCreateLangController } from './controllers/common-create-lang.controller';
import { CommonCreateLangsController } from './controllers/common-create-langs.controller';
import { CommonDeleteLangByIdController } from './controllers/common-delete-lang-by-id.controller';
import { CommonFindLangByIdController } from './controllers/common-find-lang-by-id.controller';
import { CommonFindLangController } from './controllers/common-find-lang.controller';
import { CommonGetLangsController } from './controllers/common-get-langs.controller';
import { CommonPaginateLangsController } from './controllers/common-paginate-langs.controller';
import { CommonUpdateLangByIdController } from './controllers/common-update-lang-by-id.controller';

// 5 - import resolvers
import { CommonCreateLangResolver } from './resolvers/common-create-lang.resolver';
import { CommonCreateLangsResolver } from './resolvers/common-create-langs.resolver';
import { CommonDeleteLangByIdResolver } from './resolvers/common-delete-lang-by-id.resolver';
import { CommonFindLangByIdResolver } from './resolvers/common-find-lang-by-id.resolver';
import { CommonFindLangResolver } from './resolvers/common-find-lang.resolver';
import { CommonGetLangsResolver } from './resolvers/common-get-langs.resolver';
import { CommonPaginateLangsResolver } from './resolvers/common-paginate-langs.resolver';
import { CommonUpdateLangByIdResolver } from './resolvers/common-update-lang-by-id.resolver';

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
