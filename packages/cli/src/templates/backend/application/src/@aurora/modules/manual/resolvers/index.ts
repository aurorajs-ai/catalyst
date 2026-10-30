import { ManualFindChapterResolver } from './manual-find-chapter.resolver.js';
import { ManualFindIndexResolver } from './manual-find-index.resolver.js';
import { ManualReportSearchNoClickResolver } from './manual-report-search-no-click.resolver.js';
import { ManualSearchResolver } from './manual-search.resolver.js';

export * from './manual-find-chapter.resolver.js';
export * from './manual-find-index.resolver.js';
export * from './manual-report-search-no-click.resolver.js';
export * from './manual-search.resolver.js';

export const ManualResolvers = [
  ManualFindIndexResolver,
  ManualFindChapterResolver,
  ManualSearchResolver,
  ManualReportSearchNoClickResolver,
];
