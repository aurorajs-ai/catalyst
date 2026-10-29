import { ManualFindChapterHandler } from './manual-find-chapter.handler.js';
import { ManualFindIndexHandler } from './manual-find-index.handler.js';

export * from './manual-find-chapter.handler.js';
export * from './manual-find-index.handler.js';

export const ManualHandlers = [ManualFindIndexHandler, ManualFindChapterHandler];
