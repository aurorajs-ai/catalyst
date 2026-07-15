import { GapFinderUpdatePeerGroupByIdHandler } from '@app/gap-finder/peer-group';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { z } from 'zod';
import {
  BudgetExceededError,
  LlmInvalidJsonError,
  LlmProviderUnavailableError,
  LlmRateLimitedError,
} from '../domain/errors';
import { GAP_FINDER_LLM_PROVIDER, LlmProvider } from '../domain/ports';
import {
  buildPeerCurationUserPrompt,
  PEER_CURATION_PROMPT_VERSION,
  PEER_CURATION_SYSTEM_PROMPT,
  PEER_CURATION_TASK,
} from '../domain/prompts/peer-curation.prompt';
import { ResolveTaskConfigService } from './resolve-task-config.service';

export interface PeerCurationTarget {
  ticker: string;
}

/**
 * A candidate ready for curation — the peer_group row id (to update on discard/comment) plus the
 * ticker (structurally satisfies the domain `PeerCurationCandidate` used to build the prompt).
 * Named differently from the domain type to avoid a barrel re-export collision (both are
 * legitimately named "PeerCurationCandidate" at their own layer).
 */
export interface CuratablePeerCandidate {
  /** `peer_group.id` — the row to update on discard/comment. */
  peerGroupId: string;
  ticker: string;
}

/**
 * `reason` caps at 500 (F1 fix, `peer_group.curationReason` is `varchar(500)`): validating the
 * length HERE — inside `completeJson`'s zod parse, BEFORE any candidate is touched — makes an
 * over-length reason fail the WHOLE batch atomically as `LlmInvalidJsonError` (caught below,
 * degrades honestly). Without this ceiling, an over-length reason would only fail later, at the
 * DB `varchar` constraint, MID-LOOP — after earlier candidates in the same batch were already
 * written (silent partial curation).
 */
const PeerCurationResultSchema = z.array(
  z.object({
    ticker: z.string(),
    keep: z.boolean(),
    reason: z.string().min(1).max(500),
  }),
);

/**
 * Peer-curation pilot (design D8, BR-030): sends already-resolved peer candidates to the LLM and
 * applies `{ticker, keep, reason}` results — `keep=false` discards (`isActive=false`), any
 * `reason` is stored (`curationReason`). NEVER creates a peer: a result whose `ticker` is not in
 * the candidate set is ignored. LLM failure (`LlmDownError`/`LlmRateLimitedError` after fallback,
 * `BudgetExceededError`, `LlmInvalidJsonError`) degrades — logs a warning and leaves the
 * candidates untouched, never throws — so the PEERS pipeline step never fails the study.
 */
@Injectable()
export class PeerCurationService {
  private readonly logger = new Logger(PeerCurationService.name);

  constructor(
    @Inject(GAP_FINDER_LLM_PROVIDER) private readonly llmProvider: LlmProvider,
    private readonly updatePeerGroupByIdHandler: GapFinderUpdatePeerGroupByIdHandler,
    private readonly resolveTaskConfig: ResolveTaskConfigService,
  ) {}

  /**
   * BR-018 honesty probe (F3 fix): resolves `ai_task_config` for the curation task WITHOUT
   * calling the LLM — a cheap DB read only, no tokens spent. `LaunchStudyHandler` calls this
   * BEFORE writing `currentStep: PEERS`: when curation is a GUARANTEED no-op (no config row →
   * `LlmProviderUnavailableError` family, F6 fix — see `LlmTaskNotConfiguredError`), it returns
   * `false` so the caller can skip the PEERS step ENTIRELY — `study_run` never claims work that
   * cannot happen (BR-GAPFINDER-018). Any OTHER error is unexpected and is NOT swallowed here —
   * masking it as "not configured" would hide a real infrastructure problem.
   */
  async canCurate(): Promise<boolean> {
    try {
      await this.resolveTaskConfig.resolve(PEER_CURATION_TASK);
      return true;
    } catch (error) {
      if (error instanceof LlmProviderUnavailableError) {
        return false;
      }

      throw error;
    }
  }

  async curate(
    target: PeerCurationTarget,
    candidates: CuratablePeerCandidate[],
    studyRunId: string,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    if (candidates.length === 0) {
      return;
    }

    const candidatesByTicker = new Map(
      candidates.map((candidate) => [candidate.ticker, candidate]),
    );

    let results: z.infer<typeof PeerCurationResultSchema>;

    try {
      const response = await this.llmProvider.completeJson(
        {
          task: PEER_CURATION_TASK,
          system: PEER_CURATION_SYSTEM_PROMPT,
          messages: [{ role: 'user', content: buildPeerCurationUserPrompt(target, candidates) }],
          promptVersion: PEER_CURATION_PROMPT_VERSION,
          studyRunId,
        },
        PeerCurationResultSchema,
      );
      results = response.data;
    } catch (error) {
      if (
        error instanceof LlmProviderUnavailableError ||
        error instanceof LlmRateLimitedError ||
        error instanceof BudgetExceededError ||
        error instanceof LlmInvalidJsonError
      ) {
        this.logger.warn(
          `Peer curation degraded for study run "${studyRunId}" (target ${target.ticker}) — ` +
            `${(error as Error).name}: ${(error as Error).message}. Peers left uncurated.`,
        );
        return;
      }

      throw error;
    }

    for (const result of results) {
      const candidate = candidatesByTicker.get(result.ticker);

      // BR-030: a ticker outside the resolved candidate set is IGNORED — curation never invents peers.
      if (!candidate) {
        this.logger.warn(
          `Peer curation for study run "${studyRunId}" returned an invented ticker "${result.ticker}" — ignored.`,
        );
        continue;
      }

      await this.updatePeerGroupByIdHandler.main(
        result.keep
          ? { id: candidate.peerGroupId, curationReason: result.reason }
          : { id: candidate.peerGroupId, isActive: false, curationReason: result.reason },
        undefined,
        handlerMeta,
      );
    }
  }
}
