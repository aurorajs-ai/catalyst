import { ManualFindChapterResolver } from './manual-find-chapter.resolver.js';
import { ManualFindIndexResolver } from './manual-find-index.resolver.js';

export * from './manual-find-chapter.resolver.js';
export * from './manual-find-index.resolver.js';

export const ManualResolvers = [ManualFindIndexResolver, ManualFindChapterResolver];
