import { ManualFindChapterHandler } from './manual-find-chapter.handler.js';
import { ManualFindIndexHandler } from './manual-find-index.handler.js';
import { ManualReportSearchNoClickHandler } from './manual-report-search-no-click.handler.js';
import { ManualSearchHandler } from './manual-search.handler.js';

export * from './manual-catalog-section-reader.js';
export * from './manual-find-chapter.handler.js';
export * from './manual-find-index.handler.js';
export * from './manual-report-search-no-click.handler.js';
export * from './manual-search.handler.js';

export const ManualHandlers = [
  ManualFindIndexHandler,
  ManualFindChapterHandler,
  ManualSearchHandler,
  ManualReportSearchNoClickHandler,
];
