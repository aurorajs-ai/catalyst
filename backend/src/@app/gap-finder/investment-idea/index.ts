/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/investment-idea.aurora.yaml
 */
// 1 - export domain
export * from './domain';

// 2 - export infrastructure
export { GapFinderDrizzleInvestmentIdeaRepository } from './infrastructure/drizzle/gap-finder-drizzle-investment-idea.repository';
export { gapFinderInvestmentIdeaTable } from './infrastructure/drizzle/gap-finder-drizzle-investment-idea.schema';

// 3 - import services
import { GapFinderCreateInvestmentIdeaService } from './application/create/gap-finder-create-investment-idea.service';
import { GapFinderCreateInvestmentIdeasService } from './application/create/gap-finder-create-investment-ideas.service';
import { GapFinderDeleteInvestmentIdeaByIdService } from './application/delete/gap-finder-delete-investment-idea-by-id.service';
import { GapFinderDeleteInvestmentIdeasService } from './application/delete/gap-finder-delete-investment-ideas.service';
import { GapFinderFindInvestmentIdeaByIdService } from './application/find/gap-finder-find-investment-idea-by-id.service';
import { GapFinderFindInvestmentIdeaService } from './application/find/gap-finder-find-investment-idea.service';
import { GapFinderGetInvestmentIdeasService } from './application/get/gap-finder-get-investment-ideas.service';
import { GapFinderPaginateInvestmentIdeasService } from './application/paginate/gap-finder-paginate-investment-ideas.service';
import { GapFinderUpdateInvestmentIdeaByIdService } from './application/update/gap-finder-update-investment-idea-by-id.service';
import { GapFinderUpdateInvestmentIdeasService } from './application/update/gap-finder-update-investment-ideas.service';

// 4 - import handlers
import { GapFinderCreateInvestmentIdeaHandler } from './application/create/gap-finder-create-investment-idea.handler';
import { GapFinderCreateInvestmentIdeasHandler } from './application/create/gap-finder-create-investment-ideas.handler';
import { GapFinderDeleteInvestmentIdeaByIdHandler } from './application/delete/gap-finder-delete-investment-idea-by-id.handler';
import { GapFinderDeleteInvestmentIdeasHandler } from './application/delete/gap-finder-delete-investment-ideas.handler';
import { GapFinderFindInvestmentIdeaByIdHandler } from './application/find/gap-finder-find-investment-idea-by-id.handler';
import { GapFinderFindInvestmentIdeaHandler } from './application/find/gap-finder-find-investment-idea.handler';
import { GapFinderGetInvestmentIdeasHandler } from './application/get/gap-finder-get-investment-ideas.handler';
import { GapFinderPaginateInvestmentIdeasHandler } from './application/paginate/gap-finder-paginate-investment-ideas.handler';
import { GapFinderUpdateInvestmentIdeaByIdHandler } from './application/update/gap-finder-update-investment-idea-by-id.handler';
import { GapFinderUpdateInvestmentIdeasHandler } from './application/update/gap-finder-update-investment-ideas.handler';

export const GapFinderInvestmentIdeaHandlers = [
  GapFinderCreateInvestmentIdeaHandler,
  GapFinderCreateInvestmentIdeasHandler,
  GapFinderPaginateInvestmentIdeasHandler,
  GapFinderGetInvestmentIdeasHandler,
  GapFinderFindInvestmentIdeaByIdHandler,
  GapFinderFindInvestmentIdeaHandler,
  GapFinderUpdateInvestmentIdeaByIdHandler,
  GapFinderUpdateInvestmentIdeasHandler,
  GapFinderDeleteInvestmentIdeaByIdHandler,
  GapFinderDeleteInvestmentIdeasHandler,
];

export const GapFinderInvestmentIdeaServices = [
  GapFinderCreateInvestmentIdeaService,
  GapFinderCreateInvestmentIdeasService,
  GapFinderPaginateInvestmentIdeasService,
  GapFinderGetInvestmentIdeasService,
  GapFinderFindInvestmentIdeaService,
  GapFinderFindInvestmentIdeaByIdService,
  GapFinderUpdateInvestmentIdeaByIdService,
  GapFinderUpdateInvestmentIdeasService,
  GapFinderDeleteInvestmentIdeaByIdService,
  GapFinderDeleteInvestmentIdeasService,
];
// 5 - export services
export {
  GapFinderCreateInvestmentIdeaService,
  GapFinderCreateInvestmentIdeasService,
  GapFinderDeleteInvestmentIdeaByIdService,
  GapFinderDeleteInvestmentIdeasService,
  GapFinderFindInvestmentIdeaByIdService,
  GapFinderFindInvestmentIdeaService,
  GapFinderGetInvestmentIdeasService,
  GapFinderPaginateInvestmentIdeasService,
  GapFinderUpdateInvestmentIdeaByIdService,
  GapFinderUpdateInvestmentIdeasService,
};

// 6 - export handlers
export {
  GapFinderCreateInvestmentIdeaHandler,
  GapFinderCreateInvestmentIdeasHandler,
  GapFinderDeleteInvestmentIdeaByIdHandler,
  GapFinderDeleteInvestmentIdeasHandler,
  GapFinderFindInvestmentIdeaByIdHandler,
  GapFinderFindInvestmentIdeaHandler,
  GapFinderGetInvestmentIdeasHandler,
  GapFinderPaginateInvestmentIdeasHandler,
  GapFinderUpdateInvestmentIdeaByIdHandler,
  GapFinderUpdateInvestmentIdeasHandler,
};

