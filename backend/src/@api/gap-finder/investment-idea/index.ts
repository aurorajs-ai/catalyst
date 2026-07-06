/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/investment-idea.aurora.yaml
 */
// 1 - export DTOs
export { GapFinderCreateInvestmentIdeaDto } from './dto/gap-finder-create-investment-idea.dto';
export { GapFinderInvestmentIdeaDto } from './dto/gap-finder-investment-idea.dto';
export { GapFinderUpdateInvestmentIdeaByIdDto } from './dto/gap-finder-update-investment-idea-by-id.dto';
export { GapFinderUpdateInvestmentIdeasDto } from './dto/gap-finder-update-investment-ideas.dto';

// 2 - export controllers
export {
  GapFinderCreateInvestmentIdeaController,
  GapFinderCreateInvestmentIdeasController,
  GapFinderDeleteInvestmentIdeaByIdController,
  GapFinderDeleteInvestmentIdeasController,
  GapFinderFindInvestmentIdeaByIdController,
  GapFinderFindInvestmentIdeaController,
  GapFinderGetInvestmentIdeasController,
  GapFinderPaginateInvestmentIdeasController,
  GapFinderUpdateInvestmentIdeaByIdController,
  GapFinderUpdateInvestmentIdeasController,
};

// 3 - export resolvers
export {
  GapFinderCreateInvestmentIdeaResolver,
  GapFinderCreateInvestmentIdeasResolver,
  GapFinderDeleteInvestmentIdeaByIdResolver,
  GapFinderDeleteInvestmentIdeasResolver,
  GapFinderFindInvestmentIdeaByIdResolver,
  GapFinderFindInvestmentIdeaResolver,
  GapFinderGetInvestmentIdeasResolver,
  GapFinderPaginateInvestmentIdeasResolver,
  GapFinderUpdateInvestmentIdeaByIdResolver,
  GapFinderUpdateInvestmentIdeasResolver,
};

// 4 - import controllers
import { GapFinderCreateInvestmentIdeaController } from './controllers/gap-finder-create-investment-idea.controller';
import { GapFinderCreateInvestmentIdeasController } from './controllers/gap-finder-create-investment-ideas.controller';
import { GapFinderDeleteInvestmentIdeaByIdController } from './controllers/gap-finder-delete-investment-idea-by-id.controller';
import { GapFinderDeleteInvestmentIdeasController } from './controllers/gap-finder-delete-investment-ideas.controller';
import { GapFinderFindInvestmentIdeaByIdController } from './controllers/gap-finder-find-investment-idea-by-id.controller';
import { GapFinderFindInvestmentIdeaController } from './controllers/gap-finder-find-investment-idea.controller';
import { GapFinderGetInvestmentIdeasController } from './controllers/gap-finder-get-investment-ideas.controller';
import { GapFinderPaginateInvestmentIdeasController } from './controllers/gap-finder-paginate-investment-ideas.controller';
import { GapFinderUpdateInvestmentIdeaByIdController } from './controllers/gap-finder-update-investment-idea-by-id.controller';
import { GapFinderUpdateInvestmentIdeasController } from './controllers/gap-finder-update-investment-ideas.controller';

// 5 - import resolvers
import { GapFinderCreateInvestmentIdeaResolver } from './resolvers/gap-finder-create-investment-idea.resolver';
import { GapFinderCreateInvestmentIdeasResolver } from './resolvers/gap-finder-create-investment-ideas.resolver';
import { GapFinderDeleteInvestmentIdeaByIdResolver } from './resolvers/gap-finder-delete-investment-idea-by-id.resolver';
import { GapFinderDeleteInvestmentIdeasResolver } from './resolvers/gap-finder-delete-investment-ideas.resolver';
import { GapFinderFindInvestmentIdeaByIdResolver } from './resolvers/gap-finder-find-investment-idea-by-id.resolver';
import { GapFinderFindInvestmentIdeaResolver } from './resolvers/gap-finder-find-investment-idea.resolver';
import { GapFinderGetInvestmentIdeasResolver } from './resolvers/gap-finder-get-investment-ideas.resolver';
import { GapFinderPaginateInvestmentIdeasResolver } from './resolvers/gap-finder-paginate-investment-ideas.resolver';
import { GapFinderUpdateInvestmentIdeaByIdResolver } from './resolvers/gap-finder-update-investment-idea-by-id.resolver';
import { GapFinderUpdateInvestmentIdeasResolver } from './resolvers/gap-finder-update-investment-ideas.resolver';

export const GapFinderInvestmentIdeaApiControllers = [
  GapFinderCreateInvestmentIdeaController,
  GapFinderCreateInvestmentIdeasController,
  GapFinderPaginateInvestmentIdeasController,
  GapFinderGetInvestmentIdeasController,
  GapFinderFindInvestmentIdeaByIdController,
  GapFinderFindInvestmentIdeaController,
  GapFinderUpdateInvestmentIdeaByIdController,
  GapFinderUpdateInvestmentIdeasController,
  GapFinderDeleteInvestmentIdeaByIdController,
  GapFinderDeleteInvestmentIdeasController,
];

export const GapFinderInvestmentIdeaApiResolvers = [
  GapFinderCreateInvestmentIdeaResolver,
  GapFinderCreateInvestmentIdeasResolver,
  GapFinderPaginateInvestmentIdeasResolver,
  GapFinderGetInvestmentIdeasResolver,
  GapFinderFindInvestmentIdeaByIdResolver,
  GapFinderFindInvestmentIdeaResolver,
  GapFinderUpdateInvestmentIdeaByIdResolver,
  GapFinderUpdateInvestmentIdeasResolver,
  GapFinderDeleteInvestmentIdeaByIdResolver,
  GapFinderDeleteInvestmentIdeasResolver,
];
