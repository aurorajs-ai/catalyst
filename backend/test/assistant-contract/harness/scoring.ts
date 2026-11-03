import { retrievalCheck } from './retrieval.js';

export type ContractCoverage = 'ANSWERED' | 'PARTIAL' | 'NOT_FOUND';

export interface ContractQuestion {
  id: string;
  question: string;
  /** Route of the screen the user asks from; the chat always sends it. Omitted: no screen on display. */
  route?: string;
  /** `ANSWERED` for an in-scope question, `NOT_FOUND` for an out-of-scope one. */
  expectedCoverage: 'ANSWERED' | 'NOT_FOUND';
  expectedSectionIds: string[];
  expectedActionIds: string[];
  /** A short phrase taken verbatim from the expected section's text; none for out-of-scope questions. */
  answerSnippet?: string;
}

export interface ContractObservation {
  coverage: ContractCoverage;
  sentSectionIds: string[];
  /** Already narrowed to the sections that were sent, as the handler does. */
  citedSectionIds: string[];
  chosenActionIds: string[];
  /** Text of every section that was sent, by id. */
  sentSectionTexts: Record<string, string>;
  inputTokens: number;
  outputTokens: number;
}

export type FailureLayer = 'content' | 'retrieval' | 'harness';

export interface ScoredCase {
  id: string;
  isPass: boolean;
  layer: FailureLayer | null;
  isRetrievalHit: boolean;
  /** The answer could not be parsed: scored as a failed case in the harness layer. */
  isParseFailure: boolean;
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
  /** Failed cases whose answer could not be parsed; they are also in `failuresByLayer.harness`. */
  parseFailures: number;
  /** Questions that got no answer from the provider: not scored, not a model failure. */
  errored: number;
  erroredIds: string[];
  failedIds: string[];
  passedIds: string[];
  averageInputTokens: number;
}

const sameSet = (a: string[], b: string[]): boolean =>
  new Set(a).size === new Set(b).size && a.every((id) => b.includes(id));

const failureLayer = (
  question: ContractQuestion,
  observed: ContractObservation,
  isRetrievalHit: boolean,
): FailureLayer => {
  if (!isRetrievalHit) return 'retrieval';

  const snippet = question.answerSnippet;
  const isAnswerInSentText =
    snippet === undefined ||
    question.expectedSectionIds.some((id) => observed.sentSectionTexts[id]?.includes(snippet));

  return isAnswerInSentText ? 'harness' : 'content';
};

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
  const layer = isPass ? null : failureLayer(question, observed, retrieval.isHit);

  return {
    id: question.id,
    isPass,
    layer,
    isRetrievalHit: retrieval.isHit,
    isParseFailure: false,
    isFalseRefusal,
    isFalseAnswer,
    inputTokens: observed.inputTokens,
  };
}

export function summarize(
  cases: ScoredCase[],
  errors: { id: string; errorName: string }[] = [],
): Summary {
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
    parseFailures: failed.filter((scored) => scored.isParseFailure).length,
    errored: errors.length,
    erroredIds: errors.map(({ id }) => id),
    failedIds: failed.map((scored) => scored.id),
    passedIds: cases.filter((scored) => scored.isPass).map((scored) => scored.id),
    averageInputTokens: ratio(cases.reduce((total, scored) => total + scored.inputTokens, 0)),
  };
}
