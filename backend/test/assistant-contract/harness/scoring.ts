import { retrievalCheck } from './retrieval.js';

export type ContractCoverage = 'ANSWERED' | 'PARTIAL' | 'NOT_FOUND';

export const QUESTION_GROUPS = ['tune', 'validate'] as const;
export type QuestionGroup = (typeof QUESTION_GROUPS)[number];

export interface ContractQuestion {
  id: string;
  question: string;
  /** Declared in the JSON, never inferred: `tune` guides prompt changes, `validate` judges them. */
  group: QuestionGroup;
  /** Route of the screen the user asks from; the chat always sends it. Omitted: no screen on display. */
  route?: string;
  /**
   * `ANSWERED`: the manual answers it. `PARTIAL`: business data the assistant cannot read, but the
   * manual explains the screen where it lives (declined, citing that section). `NOT_FOUND`: out of scope.
   */
  expectedCoverage: ContractCoverage;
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

/** Every check a failed question missed, in the order of this union. */
export type FailureReason =
  | 'expected-section-not-sent'
  | 'coverage-mismatch'
  | 'expected-section-not-cited'
  | 'unexpected-citation'
  | 'action-mismatch'
  | 'snippet-missing-in-sent-text'
  | 'unparseable-answer';

/** Why one question failed. Ids, enums and booleans only: never the question or the answer text. */
export interface FailureRecord {
  id: string;
  group: QuestionGroup;
  layer: FailureLayer;
  reasons: FailureReason[];
  expectedCoverage: ContractCoverage;
  /** `null`: the answer could not be parsed. */
  declaredCoverage: ContractCoverage | null;
  expectedSectionIds: string[];
  citedSectionIds: string[];
  expectedActionIds: string[];
  chosenActionIds: string[];
  /** Every expected section was among the candidates sent. */
  isEverySectionSent: boolean;
  /**
   * The sent text of an expected section holds the `answerSnippet` (true when none is declared).
   * `null` when it cannot be judged: an expected section was not sent, or the answer was unparseable.
   */
  isAnswerSnippetFound: boolean | null;
}

export interface ScoredCase {
  id: string;
  group: QuestionGroup;
  /** Set on every failed case, `null` on a pass. */
  failure: FailureRecord | null;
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
  outputTokens: number;
}

export interface GroupSummary {
  total: number;
  passed: number;
  accuracy: number;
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
  totalOutputTokens: number;
  averageOutputTokens: number;
  byGroup: Record<QuestionGroup, GroupSummary>;
  /** One record per failed question, in question order. */
  failures: FailureRecord[];
}

const sameSet = (a: string[], b: string[]): boolean =>
  new Set(a).size === new Set(b).size && a.every((id) => b.includes(id));

const isAnswerInSentText = (question: ContractQuestion, observed: ContractObservation): boolean => {
  const snippet = question.answerSnippet;

  return (
    snippet === undefined ||
    question.expectedSectionIds.some((id) => observed.sentSectionTexts[id]?.includes(snippet))
  );
};

export function scoreCase(question: ContractQuestion, observed: ContractObservation): ScoredCase {
  const isInScope = question.expectedCoverage !== 'NOT_FOUND';
  const retrieval = retrievalCheck(question.expectedSectionIds, observed.sentSectionIds);

  const isFalseRefusal = isInScope && observed.coverage === 'NOT_FOUND';
  const isFalseAnswer = !isInScope && observed.coverage !== 'NOT_FOUND';

  const isCoverageOk = observed.coverage === question.expectedCoverage;
  const isCitationOk = isInScope
    ? question.expectedSectionIds.every((id) => observed.citedSectionIds.includes(id))
    : observed.citedSectionIds.length === 0;
  const isActionOk = sameSet(question.expectedActionIds, observed.chosenActionIds);

  const isPass = isCoverageOk && isCitationOk && isActionOk;
  // Only meaningful once every expected section was sent: an unsent text says nothing about the manual.
  const isAnswerFound = retrieval.isHit ? isAnswerInSentText(question, observed) : null;
  const layer: FailureLayer | null = isPass
    ? null
    : !retrieval.isHit
      ? 'retrieval'
      : isAnswerFound
        ? 'harness'
        : 'content';
  const checks: [isOk: boolean, reason: FailureReason][] = [
    [retrieval.isHit, 'expected-section-not-sent'],
    [isCoverageOk, 'coverage-mismatch'],
    [isCitationOk, isInScope ? 'expected-section-not-cited' : 'unexpected-citation'],
    [isActionOk, 'action-mismatch'],
    [isAnswerFound !== false, 'snippet-missing-in-sent-text'],
  ];
  const reasons = checks.flatMap(([isOk, reason]) => (isOk ? [] : [reason]));

  return {
    id: question.id,
    group: question.group,
    isPass,
    layer,
    failure: layer && {
      id: question.id,
      group: question.group,
      layer,
      reasons,
      expectedCoverage: question.expectedCoverage,
      declaredCoverage: observed.coverage,
      expectedSectionIds: question.expectedSectionIds,
      citedSectionIds: observed.citedSectionIds,
      expectedActionIds: question.expectedActionIds,
      chosenActionIds: observed.chosenActionIds,
      isEverySectionSent: retrieval.isHit,
      isAnswerSnippetFound: isAnswerFound,
    },
    isRetrievalHit: retrieval.isHit,
    isParseFailure: false,
    isFalseRefusal,
    isFalseAnswer,
    inputTokens: observed.inputTokens,
    outputTokens: observed.outputTokens,
  };
}

const summarizeGroup = (cases: ScoredCase[], group: QuestionGroup): GroupSummary => {
  const inGroup = cases.filter((scored) => scored.group === group);
  const passed = inGroup.filter((scored) => scored.isPass).length;

  return {
    total: inGroup.length,
    passed,
    accuracy: inGroup.length === 0 ? 0 : passed / inGroup.length,
  };
};

export function summarize(
  cases: ScoredCase[],
  errors: { id: string; errorName: string }[] = [],
): Summary {
  const failed = cases.filter((scored) => !scored.isPass);
  const ratio = (part: number) => (cases.length === 0 ? 0 : part / cases.length);
  const totalOutputTokens = cases.reduce((total, scored) => total + scored.outputTokens, 0);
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
    totalOutputTokens,
    averageOutputTokens: ratio(totalOutputTokens),
    byGroup: {
      tune: summarizeGroup(cases, 'tune'),
      validate: summarizeGroup(cases, 'validate'),
    },
    failures: failed.flatMap(({ failure }) => (failure ? [failure] : [])),
  };
}
