/**
 * Retry policy for the Google Sheets API client.
 *
 * The Sheets quota is 60 reads + 60 writes per minute per user. When a push
 * exhausts it, Google answers 429 until the minute window renews, so the only
 * useful wait is a full window — millisecond backoff just burns attempts.
 */

/** One quota window plus a margin, so the retry lands in a fresh window. */
export const RATE_LIMIT_WAIT_MS = 61_000;

export const RATE_LIMIT_MAX_RETRIES = 5;

/** Methods that are safe to repeat after an ambiguous failure. */
const IDEMPOTENT_METHODS = new Set(['DELETE', 'GET', 'HEAD', 'OPTIONS', 'PUT']);

const RATE_LIMIT_STATUS = 429;

/** The slice of a GaxiosError this policy reads, without depending on gaxios. */
interface RetryableError {
  config?: {
    method?: string;
    retryConfig?: { currentRetryAttempt?: number };
  };
  response?: { status?: number };
}

export interface SheetsRetryOptions {
  /** Called before each wait, so the CLI can tell the user it is not hung. */
  onRateLimitWait?: (waitMs: number) => void;
  /** Injectable for tests. Defaults to a full quota window. */
  waitMs?: number;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/**
 * Build the gaxios `retryConfig` for `google.sheets()`.
 *
 * `shouldRetry` REPLACES the gaxios default logic, so it is the single
 * authority on what repeats. The policy, by failure class:
 *
 * - 429 retries on ANY method, POST included. Sheets writes (`batchUpdate`,
 *   `values.clear`) travel as POST, which gaxios excludes by default — that
 *   exclusion is why a push used to die mid-run on a rate limit. A 429 is
 *   rejected before processing, so repeating it is always safe.
 * - 408/5xx retry ONLY on idempotent methods, keeping the recovery reads had
 *   before this policy existed. On a POST the failure is ambiguous: a
 *   `deleteDimension` that DID apply would delete a second column on retry.
 * - A connection error with no HTTP response never retries. It is not a rate
 *   limit; a 61s wait would only hide the real error.
 *
 * `retryBackoff` matches the wait to the class: full quota window (with the
 * user notified) for 429, the short default delay for transient 5xx.
 */
export function createSheetsRetryConfig(options: SheetsRetryOptions = {}) {
  const { onRateLimitWait, waitMs = RATE_LIMIT_WAIT_MS } = options;

  return {
    retryBackoff(err: RetryableError, defaultDelayMs: number): Promise<void> {
      if (err.response?.status === RATE_LIMIT_STATUS) {
        onRateLimitWait?.(waitMs);
        return sleep(waitMs);
      }

      return sleep(defaultDelayMs);
    },
    shouldRetry(err: RetryableError): boolean {
      const attempt = err.config?.retryConfig?.currentRetryAttempt ?? 0;
      if (attempt >= RATE_LIMIT_MAX_RETRIES) return false;

      const status = err.response?.status;
      if (status === undefined) return false;

      if (status === RATE_LIMIT_STATUS) return true;

      const method = err.config?.method?.toUpperCase() ?? 'GET';
      if (!IDEMPOTENT_METHODS.has(method)) return false;

      return status === 408 || (status >= 500 && status <= 599);
    },
  };
}

/** What the notifier needs from `ora`, without coupling this module to it. */
interface SpinnerLike {
  text: string;
}

/**
 * Show the rate-limit wait on the spinner, then put the previous text back, so
 * the command does not look hung during the wait nor stale after it.
 */
export function createRateLimitSpinnerNotifier(
  spinner: SpinnerLike,
): (waitMs: number) => void {
  return (waitMs) => {
    const previousText = spinner.text;
    spinner.text = `Google Sheets rate limit reached. Waiting ${Math.ceil(waitMs / 1000)}s for the quota window to renew...`;
    // Cosmetic only: unref so a pending restore never keeps the process alive after the work ends.
    setTimeout(() => {
      spinner.text = previousText;
    }, waitMs).unref();
  };
}
