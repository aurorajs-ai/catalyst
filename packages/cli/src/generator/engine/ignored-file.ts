/**
 * The `ignored file` sentinel — the declarative opt-out `catalyst origin ignore`
 * writes as a first-line marker (`// ignored file`, `# ignored file`,
 * `<!-- ignored file -->`), and the ONLY way a developer can tell the generator
 * "this file is mine now, never touch it again".
 *
 * Extracted from `file-writer.ts`'s `handleExistingFile` so BOTH write engines —
 * the template renderer (`file-writer.ts`) and the seventeen in-place patchers
 * of `CodeWriter` (fifteen ts-morph, two direct JSON rewrites) — share ONE
 * computation of the sentinel hash. Before this extraction the check lived
 * only in `file-writer.ts`, so `CodeWriter`'s patchers bypassed the opt-out
 * entirely (harden-generator-emission-contract, section 4 / design D1).
 */
import { FILE_TAGS } from '../domain/config.ts';
import { sha1 } from './lock-file.ts';

const IGNORED_HASHES: ReadonlySet<string> = new Set([
  FILE_TAGS.ignoredFile,
  FILE_TAGS.ignoredGraphQLFile,
  FILE_TAGS.ignoredHtmlFile,
]);

/**
 * True when `content`'s FULL-FILE hash, or its FIRST-LINE hash, matches one of
 * the three sentinel hashes `catalyst origin ignore` writes. Either match means
 * the file has opted out of every future write from either engine.
 */
export function isFileContentIgnored(content: string): boolean {
  const fullFileHash = sha1(content);
  const firstLine = content.split(/\r?\n/)[0] ?? '';
  const firstLineHash = sha1(firstLine);

  return IGNORED_HASHES.has(fullFileHash) || IGNORED_HASHES.has(firstLineHash);
}
