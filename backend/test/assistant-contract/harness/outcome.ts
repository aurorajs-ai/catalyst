import { retrievalCheck } from './retrieval.js';
import type { ContractQuestion, ScoredCase } from './scoring.js';

export type QuestionOutcome =
  { kind: 'scored'; scored: ScoredCase } | { kind: 'error'; id: string; errorName: string };

export interface QuestionFailure {
  /** `api`: the provider call failed. `parse`: it answered, but the answer is unusable. */
  stage: 'api' | 'parse';
  error: unknown;
  sentSectionIds: string[];
  usage?: { inputTokens: number; outputTokens: number };
}

/**
 * A parse failure is the model's (or the prompt's) fault, so it is a failed harness case; an API
 * error says nothing about the model and is reported apart. Only the error name is kept: the
 * message of a provider error can echo the question.
 */
export function classifyFailure(
  question: ContractQuestion,
  failure: QuestionFailure,
): QuestionOutcome {
  if (failure.stage === 'api') {
    const errorName = failure.error instanceof Error ? failure.error.name : 'unknown';
    return { kind: 'error', id: question.id, errorName };
  }

  const isRetrievalHit = retrievalCheck(question.expectedSectionIds, failure.sentSectionIds).isHit;

  return {
    kind: 'scored',
    scored: {
      id: question.id,
      group: question.group,
      isPass: false,
      layer: 'harness',
      failure: {
        id: question.id,
        group: question.group,
        layer: 'harness',
        reasons: ['unparseable-answer'],
        expectedCoverage: question.expectedCoverage,
        declaredCoverage: null,
        expectedSectionIds: question.expectedSectionIds,
        citedSectionIds: [],
        expectedActionIds: question.expectedActionIds,
        chosenActionIds: [],
        isEverySectionSent: isRetrievalHit,
        isAnswerSnippetFound: null,
      },
      isRetrievalHit,
      isParseFailure: true,
      isFalseRefusal: false,
      isFalseAnswer: false,
      inputTokens: failure.usage?.inputTokens ?? 0,
      outputTokens: failure.usage?.outputTokens ?? 0,
    },
  };
}
