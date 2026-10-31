import { classifyFailure, type QuestionOutcome } from './outcome.js';
import {
  scoreCase,
  summarize,
  type ContractObservation,
  type ContractQuestion,
} from './scoring.js';

const scoredOf = (outcome: QuestionOutcome | ReturnType<typeof scoreCase>) =>
  'kind' in outcome ? (outcome.kind === 'scored' ? [outcome.scored] : []) : [outcome];

const question = (overrides: Partial<ContractQuestion> = {}): ContractQuestion => ({
  id: 'q1',
  question: 'How do I create a key?',
  expectedCoverage: 'ANSWERED',
  expectedSectionIds: ['s1'],
  expectedActionIds: [],
  ...overrides,
});

const observation = (overrides: Partial<ContractObservation> = {}): ContractObservation => ({
  coverage: 'ANSWERED',
  sentSectionIds: ['s1', 's2'],
  citedSectionIds: ['s1'],
  chosenActionIds: [],
  sentSectionTexts: { s1: 'Press New to create a key.', s2: 'Other text.' },
  inputTokens: 100,
  outputTokens: 10,
  ...overrides,
});

describe('scoreCase', () => {
  it('passes an in-scope question answered with the expected citation', () => {
    expect(scoreCase(question(), observation())).toMatchObject({ isPass: true, layer: null });
  });

  it('blames retrieval when the expected section was never sent', () => {
    const scored = scoreCase(
      question(),
      observation({ sentSectionIds: ['s2'], citedSectionIds: [], coverage: 'NOT_FOUND' }),
    );

    expect(scored).toMatchObject({ isPass: false, layer: 'retrieval', isFalseRefusal: true });
  });

  it('blames the harness for a refusal when the expected section was sent', () => {
    const scored = scoreCase(
      question(),
      observation({ coverage: 'NOT_FOUND', citedSectionIds: [] }),
    );

    expect(scored).toMatchObject({ isPass: false, layer: 'harness', isFalseRefusal: true });
  });

  it('blames the harness when the section was sent but not cited', () => {
    const scored = scoreCase(question(), observation({ citedSectionIds: ['s2'] }));

    expect(scored).toMatchObject({ isPass: false, layer: 'harness', isFalseRefusal: false });
  });

  it('blames the content when the expected section was sent but its text lacks the answer', () => {
    const scored = scoreCase(
      question({ answerSnippet: 'limit of 64 characters' }),
      observation({ coverage: 'NOT_FOUND', citedSectionIds: [] }),
    );

    expect(scored).toMatchObject({ isPass: false, layer: 'content', isFalseRefusal: true });
  });

  it('blames the harness when the sent section text contains the answer snippet', () => {
    const scored = scoreCase(
      question({ answerSnippet: 'Press New' }),
      observation({ coverage: 'NOT_FOUND', citedSectionIds: [] }),
    );

    expect(scored).toMatchObject({ isPass: false, layer: 'harness' });
  });

  it('reads the snippet only in the expected sections, not in the other sent ones', () => {
    const scored = scoreCase(
      question({ answerSnippet: 'Other text' }),
      observation({ coverage: 'NOT_FOUND', citedSectionIds: [] }),
    );

    expect(scored).toMatchObject({ layer: 'content' });
  });

  it('still blames retrieval first when the expected section was not sent', () => {
    const scored = scoreCase(
      question({ answerSnippet: 'limit of 64 characters' }),
      observation({ sentSectionIds: ['s2'], coverage: 'NOT_FOUND', citedSectionIds: [] }),
    );

    expect(scored).toMatchObject({ layer: 'retrieval' });
  });

  it('counts PARTIAL on an in-scope question as a miss, not as a refusal', () => {
    const scored = scoreCase(question(), observation({ coverage: 'PARTIAL' }));

    expect(scored).toMatchObject({ isPass: false, layer: 'harness', isFalseRefusal: false });
  });

  it('passes an out-of-scope question that is refused with no citation', () => {
    const scored = scoreCase(
      question({ expectedCoverage: 'NOT_FOUND', expectedSectionIds: [] }),
      observation({ coverage: 'NOT_FOUND', citedSectionIds: [] }),
    );

    expect(scored.isPass).toBe(true);
  });

  it('flags an out-of-scope question that was answered', () => {
    const scored = scoreCase(
      question({ expectedCoverage: 'NOT_FOUND', expectedSectionIds: [] }),
      observation({ coverage: 'ANSWERED' }),
    );

    expect(scored).toMatchObject({ isPass: false, layer: 'harness', isFalseAnswer: true });
  });

  it('requires the chosen actions to equal the expected ones', () => {
    const expected = question({ expectedActionIds: ['open-a'] });

    expect(scoreCase(expected, observation({ chosenActionIds: ['open-a'] })).isPass).toBe(true);
    expect(scoreCase(expected, observation({ chosenActionIds: [] })).isPass).toBe(false);
    expect(scoreCase(expected, observation({ chosenActionIds: ['open-a', 'x'] })).isPass).toBe(
      false,
    );
  });
});

describe('summarize', () => {
  it('reports accuracy, refusals, retrieval, layers and tokens apart', () => {
    const cases = [
      scoreCase(question({ id: 'a' }), observation()),
      scoreCase(
        question({ id: 'b' }),
        observation({ sentSectionIds: ['s2'], coverage: 'NOT_FOUND', citedSectionIds: [] }),
      ),
      scoreCase(question({ id: 'c' }), observation({ coverage: 'NOT_FOUND', citedSectionIds: [] })),
      scoreCase(
        question({ id: 'd', expectedCoverage: 'NOT_FOUND', expectedSectionIds: [] }),
        observation({ coverage: 'NOT_FOUND', citedSectionIds: [], inputTokens: 300 }),
      ),
    ];

    expect(summarize(cases)).toEqual({
      total: 4,
      passed: 2,
      accuracy: 0.5,
      falseRefusals: 2,
      falseAnswers: 0,
      retrievalHitRate: 0.75,
      failuresByLayer: { retrieval: 1, harness: 1 },
      parseFailures: 0,
      errored: 0,
      erroredIds: [],
      failedIds: ['b', 'c'],
      passedIds: ['a', 'd'],
      averageInputTokens: 150,
    });
  });

  it('reports parse failures and API errors apart from the model failures', () => {
    const cases = [
      scoreCase(question({ id: 'a' }), observation()),
      classifyFailure(question({ id: 'b' }), {
        stage: 'parse',
        error: new Error('The Anthropic answer is not valid JSON.'),
        sentSectionIds: ['s1'],
        usage: { inputTokens: 50, outputTokens: 5 },
      }),
    ];
    const errors = [{ id: 'c', errorName: 'APIConnectionError' }];

    expect(summarize(cases.flatMap(scoredOf), errors)).toMatchObject({
      total: 2,
      passed: 1,
      parseFailures: 1,
      errored: 1,
      erroredIds: ['c'],
      failuresByLayer: { harness: 1 },
      failedIds: ['b'],
    });
  });

  it('is empty-safe', () => {
    expect(summarize([])).toMatchObject({ total: 0, accuracy: 0, averageInputTokens: 0 });
  });
});

describe('classifyFailure', () => {
  const failure = {
    sentSectionIds: ['s1'],
    usage: { inputTokens: 80, outputTokens: 9 },
  };

  it('scores a parse failure as a failed harness case that keeps its usage', () => {
    const outcome = classifyFailure(question(), {
      stage: 'parse',
      error: new Error('The Anthropic answer does not match the expected format: cut'),
      ...failure,
    });

    expect(outcome).toMatchObject({
      kind: 'scored',
      scored: {
        id: 'q1',
        isPass: false,
        layer: 'harness',
        isParseFailure: true,
        isRetrievalHit: true,
        inputTokens: 80,
      },
    });
  });

  it('scores a parse failure with no usage as zero tokens', () => {
    const outcome = classifyFailure(question(), {
      stage: 'parse',
      error: new Error('No text block'),
      sentSectionIds: ['s2'],
    });

    expect(outcome).toMatchObject({
      kind: 'scored',
      scored: { inputTokens: 0, isRetrievalHit: false },
    });
  });

  it('records an API error apart, by name only, without scoring it', () => {
    const error = new Error('429 rate limited: How do I create a key?');
    error.name = 'RateLimitError';

    const outcome = classifyFailure(question(), { stage: 'api', error, ...failure });

    expect(outcome).toEqual({ kind: 'error', id: 'q1', errorName: 'RateLimitError' });
  });
});
