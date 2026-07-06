/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision-review.aurora.yaml
 */
// 1 - export DTOs
export { GapFinderCreateDecisionReviewDto } from './dto/gap-finder-create-decision-review.dto';
export { GapFinderDecisionReviewDto } from './dto/gap-finder-decision-review.dto';
export { GapFinderUpdateDecisionReviewByIdDto } from './dto/gap-finder-update-decision-review-by-id.dto';
export { GapFinderUpdateDecisionReviewsDto } from './dto/gap-finder-update-decision-reviews.dto';

// 2 - export controllers
export {
  GapFinderCreateDecisionReviewController,
  GapFinderDeleteDecisionReviewByIdController,
  GapFinderDeleteDecisionReviewsController,
  GapFinderFindDecisionReviewByIdController,
  GapFinderFindDecisionReviewController,
  GapFinderGetDecisionReviewsController,
  GapFinderPaginateDecisionReviewsController,
  GapFinderUpdateDecisionReviewByIdController,
};

// 3 - export resolvers
export {
  GapFinderCreateDecisionReviewResolver,
  GapFinderDeleteDecisionReviewByIdResolver,
  GapFinderDeleteDecisionReviewsResolver,
  GapFinderFindDecisionReviewByIdResolver,
  GapFinderFindDecisionReviewResolver,
  GapFinderGetDecisionReviewsResolver,
  GapFinderPaginateDecisionReviewsResolver,
  GapFinderUpdateDecisionReviewByIdResolver,
};

// 4 - import controllers
import { GapFinderCreateDecisionReviewController } from './controllers/gap-finder-create-decision-review.controller';
import { GapFinderDeleteDecisionReviewByIdController } from './controllers/gap-finder-delete-decision-review-by-id.controller';
import { GapFinderDeleteDecisionReviewsController } from './controllers/gap-finder-delete-decision-reviews.controller';
import { GapFinderFindDecisionReviewByIdController } from './controllers/gap-finder-find-decision-review-by-id.controller';
import { GapFinderFindDecisionReviewController } from './controllers/gap-finder-find-decision-review.controller';
import { GapFinderGetDecisionReviewsController } from './controllers/gap-finder-get-decision-reviews.controller';
import { GapFinderPaginateDecisionReviewsController } from './controllers/gap-finder-paginate-decision-reviews.controller';
import { GapFinderUpdateDecisionReviewByIdController } from './controllers/gap-finder-update-decision-review-by-id.controller';

// 5 - import resolvers
import { GapFinderCreateDecisionReviewResolver } from './resolvers/gap-finder-create-decision-review.resolver';
import { GapFinderDeleteDecisionReviewByIdResolver } from './resolvers/gap-finder-delete-decision-review-by-id.resolver';
import { GapFinderDeleteDecisionReviewsResolver } from './resolvers/gap-finder-delete-decision-reviews.resolver';
import { GapFinderFindDecisionReviewByIdResolver } from './resolvers/gap-finder-find-decision-review-by-id.resolver';
import { GapFinderFindDecisionReviewResolver } from './resolvers/gap-finder-find-decision-review.resolver';
import { GapFinderGetDecisionReviewsResolver } from './resolvers/gap-finder-get-decision-reviews.resolver';
import { GapFinderPaginateDecisionReviewsResolver } from './resolvers/gap-finder-paginate-decision-reviews.resolver';
import { GapFinderUpdateDecisionReviewByIdResolver } from './resolvers/gap-finder-update-decision-review-by-id.resolver';

export const GapFinderDecisionReviewApiControllers = [
  GapFinderCreateDecisionReviewController,
  GapFinderPaginateDecisionReviewsController,
  GapFinderGetDecisionReviewsController,
  GapFinderFindDecisionReviewByIdController,
  GapFinderFindDecisionReviewController,
  GapFinderUpdateDecisionReviewByIdController,
  GapFinderDeleteDecisionReviewByIdController,
  GapFinderDeleteDecisionReviewsController,
];

export const GapFinderDecisionReviewApiResolvers = [
  GapFinderCreateDecisionReviewResolver,
  GapFinderPaginateDecisionReviewsResolver,
  GapFinderGetDecisionReviewsResolver,
  GapFinderFindDecisionReviewByIdResolver,
  GapFinderFindDecisionReviewResolver,
  GapFinderUpdateDecisionReviewByIdResolver,
  GapFinderDeleteDecisionReviewByIdResolver,
  GapFinderDeleteDecisionReviewsResolver,
];
