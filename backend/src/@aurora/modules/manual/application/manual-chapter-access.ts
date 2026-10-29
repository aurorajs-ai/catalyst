import type { ManualIndexRecord } from '../domain/index.js';

/** General chapters (no permission) are open to any authenticated principal. */
export function isManualChapterAllowed(
  chapter: Pick<ManualIndexRecord, 'permission'>,
  permissions: string[],
): boolean {
  return chapter.permission === null || permissions.includes(chapter.permission);
}
