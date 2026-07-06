/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision.aurora.yaml
 */
// 1 - export DTOs
export { GapFinderCreateDecisionDto } from './dto/gap-finder-create-decision.dto';
export { GapFinderDecisionDto } from './dto/gap-finder-decision.dto';
export { GapFinderUpdateDecisionByIdDto } from './dto/gap-finder-update-decision-by-id.dto';
export { GapFinderUpdateDecisionsDto } from './dto/gap-finder-update-decisions.dto';

// 2 - export controllers
export {
  GapFinderCreateDecisionController,
  GapFinderCreateDecisionsController,
  GapFinderDeleteDecisionByIdController,
  GapFinderDeleteDecisionsController,
  GapFinderFindDecisionByIdController,
  GapFinderFindDecisionController,
  GapFinderGetDecisionsController,
  GapFinderPaginateDecisionsController,
  GapFinderUpdateDecisionByIdController,
  GapFinderUpdateDecisionsController,
};

// 3 - export resolvers
export {
  GapFinderCreateDecisionResolver,
  GapFinderCreateDecisionsResolver,
  GapFinderDeleteDecisionByIdResolver,
  GapFinderDeleteDecisionsResolver,
  GapFinderFindDecisionByIdResolver,
  GapFinderFindDecisionResolver,
  GapFinderGetDecisionsResolver,
  GapFinderPaginateDecisionsResolver,
  GapFinderUpdateDecisionByIdResolver,
  GapFinderUpdateDecisionsResolver,
};

// 4 - import controllers
import { GapFinderCreateDecisionController } from './controllers/gap-finder-create-decision.controller';
import { GapFinderCreateDecisionsController } from './controllers/gap-finder-create-decisions.controller';
import { GapFinderDeleteDecisionByIdController } from './controllers/gap-finder-delete-decision-by-id.controller';
import { GapFinderDeleteDecisionsController } from './controllers/gap-finder-delete-decisions.controller';
import { GapFinderFindDecisionByIdController } from './controllers/gap-finder-find-decision-by-id.controller';
import { GapFinderFindDecisionController } from './controllers/gap-finder-find-decision.controller';
import { GapFinderGetDecisionsController } from './controllers/gap-finder-get-decisions.controller';
import { GapFinderPaginateDecisionsController } from './controllers/gap-finder-paginate-decisions.controller';
import { GapFinderUpdateDecisionByIdController } from './controllers/gap-finder-update-decision-by-id.controller';
import { GapFinderUpdateDecisionsController } from './controllers/gap-finder-update-decisions.controller';

// 5 - import resolvers
import { GapFinderCreateDecisionResolver } from './resolvers/gap-finder-create-decision.resolver';
import { GapFinderCreateDecisionsResolver } from './resolvers/gap-finder-create-decisions.resolver';
import { GapFinderDeleteDecisionByIdResolver } from './resolvers/gap-finder-delete-decision-by-id.resolver';
import { GapFinderDeleteDecisionsResolver } from './resolvers/gap-finder-delete-decisions.resolver';
import { GapFinderFindDecisionByIdResolver } from './resolvers/gap-finder-find-decision-by-id.resolver';
import { GapFinderFindDecisionResolver } from './resolvers/gap-finder-find-decision.resolver';
import { GapFinderGetDecisionsResolver } from './resolvers/gap-finder-get-decisions.resolver';
import { GapFinderPaginateDecisionsResolver } from './resolvers/gap-finder-paginate-decisions.resolver';
import { GapFinderUpdateDecisionByIdResolver } from './resolvers/gap-finder-update-decision-by-id.resolver';
import { GapFinderUpdateDecisionsResolver } from './resolvers/gap-finder-update-decisions.resolver';

export const GapFinderDecisionApiControllers = [
  GapFinderCreateDecisionController,
  GapFinderCreateDecisionsController,
  GapFinderPaginateDecisionsController,
  GapFinderGetDecisionsController,
  GapFinderFindDecisionByIdController,
  GapFinderFindDecisionController,
  GapFinderUpdateDecisionByIdController,
  GapFinderUpdateDecisionsController,
  GapFinderDeleteDecisionByIdController,
  GapFinderDeleteDecisionsController,
];

export const GapFinderDecisionApiResolvers = [
  GapFinderCreateDecisionResolver,
  GapFinderCreateDecisionsResolver,
  GapFinderPaginateDecisionsResolver,
  GapFinderGetDecisionsResolver,
  GapFinderFindDecisionByIdResolver,
  GapFinderFindDecisionResolver,
  GapFinderUpdateDecisionByIdResolver,
  GapFinderUpdateDecisionsResolver,
  GapFinderDeleteDecisionByIdResolver,
  GapFinderDeleteDecisionsResolver,
];
