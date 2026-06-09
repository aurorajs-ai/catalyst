/**
 * Pure resolution of `catalyst generate`'s end-of-run review mode. Kept free
 * of I/O so the precedence (flags over TTY) is unit-testable without spawning
 * a process or a prompt.
 */

export type ReviewMode = 'interactive' | 'skip';

export interface ReviewModeInputs {
  /** `Boolean(process.stdout.isTTY)` at the call site. */
  isTty: boolean;
  /** The `--no-review` flag. */
  noReview: boolean;
  /** The `--review` flag. */
  review: boolean;
}

/**
 * Precedence: an explicit flag always wins over TTY detection.
 * - `--review`    → interactive
 * - `--no-review` → skip
 * - neither       → interactive on a TTY, skip otherwise
 *
 * `--review` and `--no-review` are declared mutually exclusive at the oclif
 * flag layer, so both being true never reaches here; if it ever did,
 * `--review` wins.
 */
export function resolveReviewMode({
  isTty,
  noReview,
  review,
}: ReviewModeInputs): ReviewMode {
  if (review) return 'interactive';
  if (noReview) return 'skip';
  return isTty ? 'interactive' : 'skip';
}
