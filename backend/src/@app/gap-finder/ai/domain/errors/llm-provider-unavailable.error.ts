/**
 * Shared base of the "this LLM call cannot happen right now" error family (F6 polish). `LlmDownError`
 * (provider unreachable/misconfigured) and `LlmTaskNotConfiguredError` (no `ai_task_config` row for
 * the task) are SIBLINGS under this base — neither extends the other — so:
 *   - a precise check like `error instanceof LlmDownError` (e.g. `dispatchWithFallback`'s
 *     retry-eligibility gate) stays precise: "no config row" is never mistaken for "retryable".
 *   - a caller that wants "treat as degraded, whatever the specific reason" (e.g.
 *     `PeerCurationService`'s degradation catches) can check `instanceof LlmProviderUnavailableError`
 *     ONCE instead of enumerating every concrete subclass.
 */
export abstract class LlmProviderUnavailableError extends Error {}
