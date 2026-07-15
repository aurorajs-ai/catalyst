/**
 * `ai_task_config.task` key for the peer-curation pilot (design D8). Also the criticality-catalog
 * lookup key and the `ai_usage.task` value the middleware persists.
 */
export const PEER_CURATION_TASK = 'peer-curation';

/**
 * v1 prompts are in-code constants, one module per task (design D6) — no prompt registry/DB
 * storage (YAGNI, HR-MODES-001: one task, one prompt). Bump the date suffix whenever the prompt
 * text changes; the version threads into `ai_usage.promptVersion` for reproducibility.
 */
export const PEER_CURATION_PROMPT_VERSION = 'peer-curation@2026-07-15';

export const PEER_CURATION_SYSTEM_PROMPT =
  'You are a sell-side equity research assistant curating a peer-comparison group for equity ' +
  'valuation. You receive a target company and a list of ALREADY-RESOLVED peer candidates. Your ' +
  'ONLY job is to discard candidates that are not genuinely comparable (different business model, ' +
  'sub-scale, delisted/frozen, or otherwise a poor comparable) and to add a short reason for every ' +
  'candidate you evaluate. You MUST NEVER propose a new ticker that is not in the candidate list — ' +
  'any ticker outside the candidate list is ignored by the caller. Respond with valid JSON only: ' +
  'a JSON array of objects, each with exactly the keys "ticker" (string, one of the candidate ' +
  'tickers), "keep" (boolean — false discards the candidate), and "reason" (non-empty string, ' +
  'MAXIMUM 300 CHARACTERS, explaining the decision — a reason longer than that is rejected and ' +
  'discards the whole response, so keep it concise). No prose outside the JSON array.';

export interface PeerCurationCandidate {
  ticker: string;
}

export function buildPeerCurationUserPrompt(
  target: PeerCurationCandidate,
  candidates: PeerCurationCandidate[],
): string {
  const candidateList = candidates.map((candidate) => candidate.ticker).join(', ');

  return (
    `Target company: ${target.ticker}\n` +
    `Candidate peers already resolved by ingestion: ${candidateList}\n\n` +
    'Evaluate each candidate peer against the target and return the JSON array described in the ' +
    'system prompt — one entry per candidate, never inventing a ticker outside this list.'
  );
}
