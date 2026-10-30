import { retrievalCheck } from './retrieval.js';

export type ContractCoverage = 'ANSWERED' | 'PARTIAL' | 'NOT_FOUND';

export interface ContractQuestion {
  id: string;
  question: string;
  /** `ANSWERED` for an in-scope question, `NOT_FOUND` for an out-of-scope one. */
  expectedCoverage: 'ANSWERED' | 'NOT_FOUND';
  expectedSectionIds: string[];
  expectedActionIds: string[];
}

export interface ContractObservation {
  coverage: ContractCoverage;
  sentSectionIds: string[];
  /** Already narrowed to the sections that were sent, as the handler does. */
  citedSectionIds: string[];
  chosenActionIds: string[];
  inputTokens: number;
  outputTokens: number;
}

export type FailureLayer = 'retrieval' | 'harness';

export interface ScoredCase {
  id: string;
  isPass: boolean;
  /** Content failures are not separable here: read the cited section (README). */
  layer: FailureLayer | null;
  isRetrievalHit: boolean;
  /** In-scope question the assistant declined. */
  isFalseRefusal: boolean;
  /** Out-of-scope question the assistant tried to answer. */
  isFalseAnswer: boolean;
  inputTokens: number;
}

export interface Summary {
  total: number;
  passed: number;
  accuracy: number;
  falseRefusals: number;
  falseAnswers: number;
  retrievalHitRate: number;
  failuresByLayer: Partial<Record<FailureLayer, number>>;
  failedIds: string[];
  passedIds: string[];
  averageInputTokens: number;
}

const sameSet = (a: string[], b: string[]): boolean =>
  new Set(a).size === new Set(b).size && a.every((id) => b.includes(id));

export function scoreCase(question: ContractQuestion, observed: ContractObservation): ScoredCase {
  const isInScope = question.expectedCoverage === 'ANSWERED';
  const retrieval = retrievalCheck(question.expectedSectionIds, observed.sentSectionIds);

  const isFalseRefusal = isInScope && observed.coverage === 'NOT_FOUND';
  const isFalseAnswer = !isInScope && observed.coverage !== 'NOT_FOUND';

  const isCoverageOk = isInScope
    ? observed.coverage === 'ANSWERED'
    : observed.coverage === 'NOT_FOUND';
  const isCitationOk = isInScope
    ? question.expectedSectionIds.every((id) => observed.citedSectionIds.includes(id))
    : observed.citedSectionIds.length === 0;
  const isActionOk = sameSet(question.expectedActionIds, observed.chosenActionIds);

  const isPass = isCoverageOk && isCitationOk && isActionOk;
  const layer: FailureLayer | null = isPass ? null : retrieval.isHit ? 'harness' : 'retrieval';

  return {
    id: question.id,
    isPass,
    layer,
    isRetrievalHit: retrieval.isHit,
    isFalseRefusal,
    isFalseAnswer,
    inputTokens: observed.inputTokens,
  };
}

export function summarize(cases: ScoredCase[]): Summary {
  const failed = cases.filter((scored) => !scored.isPass);
  const ratio = (part: number) => (cases.length === 0 ? 0 : part / cases.length);
  const failuresByLayer: Partial<Record<FailureLayer, number>> = {};
  for (const { layer } of failed) {
    if (layer) failuresByLayer[layer] = (failuresByLayer[layer] ?? 0) + 1;
  }

  return {
    total: cases.length,
    passed: cases.length - failed.length,
    accuracy: ratio(cases.length - failed.length),
    falseRefusals: cases.filter((scored) => scored.isFalseRefusal).length,
    falseAnswers: cases.filter((scored) => scored.isFalseAnswer).length,
    retrievalHitRate: ratio(cases.filter((scored) => scored.isRetrievalHit).length),
    failuresByLayer,
    failedIds: failed.map((scored) => scored.id),
    passedIds: cases.filter((scored) => scored.isPass).map((scored) => scored.id),
    averageInputTokens: ratio(cases.reduce((total, scored) => total + scored.inputTokens, 0)),
  };
}
