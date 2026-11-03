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
  group: 'tune',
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

describe('scoreCase with a PARTIAL expectation', () => {
  const partial = question({ expectedCoverage: 'PARTIAL' });

  it('passes when the model declares PARTIAL and cites the expected section', () => {
    const scored = scoreCase(partial, observation({ coverage: 'PARTIAL' }));

    expect(scored).toMatchObject({
      isPass: true,
      layer: null,
      failure: null,
      isFalseRefusal: false,
      isFalseAnswer: false,
    });
  });

  it('fails with coverage-mismatch when the model declares ANSWERED', () => {
    const scored = scoreCase(partial, observation({ coverage: 'ANSWERED' }));

    expect(scored).toMatchObject({ isPass: false, isFalseRefusal: false, isFalseAnswer: false });
    expect(scored.failure?.reasons).toEqual(['coverage-mismatch']);
  });

  it('counts a NOT_FOUND declaration as a false refusal', () => {
    const scored = scoreCase(partial, observation({ coverage: 'NOT_FOUND', citedSectionIds: [] }));

    expect(scored).toMatchObject({ isPass: false, isFalseRefusal: true, isFalseAnswer: false });
    expect(scored.failure?.reasons).toEqual(['coverage-mismatch', 'expected-section-not-cited']);
  });

  it('fails with expected-section-not-cited when PARTIAL does not cite the section', () => {
    const scored = scoreCase(partial, observation({ coverage: 'PARTIAL', citedSectionIds: [] }));

    expect(scored.failure?.reasons).toEqual(['expected-section-not-cited']);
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

    expect(summarize(cases)).toMatchObject({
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

  it('reports accuracy for each group apart from the overall figure', () => {
    const cases = [
      scoreCase(question({ id: 'a', group: 'tune' }), observation()),
      scoreCase(question({ id: 'b', group: 'tune' }), observation({ coverage: 'NOT_FOUND' })),
      scoreCase(question({ id: 'c', group: 'validate' }), observation()),
      scoreCase(question({ id: 'd', group: 'validate' }), observation()),
      scoreCase(question({ id: 'e', group: 'validate' }), observation()),
      scoreCase(question({ id: 'f', group: 'validate' }), observation({ citedSectionIds: [] })),
    ];

    expect(summarize(cases)).toMatchObject({
      accuracy: 4 / 6,
      byGroup: {
        tune: { total: 2, passed: 1, accuracy: 0.5 },
        validate: { total: 4, passed: 3, accuracy: 0.75 },
      },
    });
  });

  it('reports a group with no questions as zero, not NaN', () => {
    const cases = [scoreCase(question({ group: 'tune' }), observation())];

    expect(summarize(cases).byGroup.validate).toEqual({ total: 0, passed: 0, accuracy: 0 });
  });

  it('records the total and average output tokens of the run', () => {
    const cases = [
      scoreCase(question({ id: 'a' }), observation({ outputTokens: 10 })),
      scoreCase(question({ id: 'b' }), observation({ outputTokens: 30 })),
    ];

    expect(summarize(cases)).toMatchObject({ totalOutputTokens: 40, averageOutputTokens: 20 });
  });

  it('carries one failure record per failed question and none for a pass', () => {
    const cases = [
      scoreCase(question({ id: 'a' }), observation()),
      scoreCase(question({ id: 'b' }), observation({ coverage: 'NOT_FOUND', citedSectionIds: [] })),
    ];

    expect(summarize(cases).failures.map(({ id }) => id)).toEqual(['b']);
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

describe('failure record', () => {
  const failureOf = (q: ContractQuestion, o: ContractObservation) => {
    const { failure } = scoreCase(q, o);
    if (!failure) throw new Error('The case was expected to fail');
    return failure;
  };

  it('holds the expected and the observed ids, the coverage and the checks', () => {
    const failure = failureOf(
      question({
        id: 'q9',
        group: 'validate',
        expectedSectionIds: ['s1', 's3'],
        expectedActionIds: ['a1'],
        answerSnippet: 'Press New',
      }),
      observation({
        coverage: 'PARTIAL',
        sentSectionIds: ['s1', 's2', 's3'],
        citedSectionIds: ['s1'],
        chosenActionIds: ['a2'],
        sentSectionTexts: { s1: 'Press New to create.', s2: 'x', s3: 'y' },
      }),
    );

    expect(failure).toEqual({
      id: 'q9',
      group: 'validate',
      layer: 'harness',
      reasons: ['coverage-mismatch', 'expected-section-not-cited', 'action-mismatch'],
      expectedCoverage: 'ANSWERED',
      declaredCoverage: 'PARTIAL',
      expectedSectionIds: ['s1', 's3'],
      citedSectionIds: ['s1'],
      expectedActionIds: ['a1'],
      chosenActionIds: ['a2'],
      isEverySectionSent: true,
      isAnswerSnippetFound: true,
    });
  });

  it('keeps the layer and its precedence whatever the reasons are', () => {
    const notSent = failureOf(
      question(),
      observation({ sentSectionIds: ['s2'], coverage: 'NOT_FOUND', citedSectionIds: [] }),
    );
    const noSnippet = failureOf(
      question({ answerSnippet: 'limit of 64 characters' }),
      observation({ coverage: 'NOT_FOUND', citedSectionIds: [] }),
    );

    expect([notSent.layer, notSent.isEverySectionSent]).toEqual(['retrieval', false]);
    // The text of an unsent section is unknown: the record must not read as «the manual lacks it».
    expect(notSent.isAnswerSnippetFound).toBeNull();
    expect([noSnippet.layer, noSnippet.isAnswerSnippetFound]).toEqual(['content', false]);
  });

  describe('reasons', () => {
    const outOfScope = question({ expectedCoverage: 'NOT_FOUND', expectedSectionIds: [] });

    it.each([
      [
        'expected-section-not-sent (it also cannot be cited)',
        question(),
        observation({ sentSectionIds: ['s2'], citedSectionIds: [] }),
        ['expected-section-not-sent', 'expected-section-not-cited'],
      ],
      [
        'coverage-mismatch',
        question(),
        observation({ coverage: 'PARTIAL' }),
        ['coverage-mismatch'],
      ],
      [
        'expected-section-not-cited',
        question(),
        observation({ citedSectionIds: ['s2'] }),
        ['expected-section-not-cited'],
      ],
      [
        'unexpected-citation',
        outOfScope,
        observation({ coverage: 'NOT_FOUND', citedSectionIds: ['s2'] }),
        ['unexpected-citation'],
      ],
      [
        'action-mismatch',
        question(),
        observation({ chosenActionIds: ['a9'] }),
        ['action-mismatch'],
      ],
      [
        'snippet-missing-in-sent-text (with the checks that failed beside it)',
        question({ answerSnippet: 'limit of 64 characters' }),
        observation({ coverage: 'NOT_FOUND', citedSectionIds: [] }),
        ['coverage-mismatch', 'expected-section-not-cited', 'snippet-missing-in-sent-text'],
      ],
    ] as [string, ContractQuestion, ContractObservation, string[]][])(
      'lists %s',
      (_label, q, o, reasons) => {
        expect(failureOf(q, o).reasons).toEqual(reasons);
      },
    );

    it('lists coverage and citation together for an in-scope answer that cites nothing', () => {
      const failure = failureOf(
        question(),
        observation({ coverage: 'PARTIAL', citedSectionIds: [] }),
      );

      expect(failure.reasons).toEqual(['coverage-mismatch', 'expected-section-not-cited']);
    });

    it('counts an out-of-scope question declared PARTIAL as a false answer', () => {
      const scored = scoreCase(outOfScope, observation({ coverage: 'PARTIAL' }));

      expect(scored).toMatchObject({ isFalseAnswer: true, isFalseRefusal: false });
    });

    it('lists coverage and citation together for an out-of-scope question that was answered', () => {
      const failure = failureOf(outOfScope, observation({ coverage: 'PARTIAL' }));

      expect(failure.reasons).toEqual(['coverage-mismatch', 'unexpected-citation']);
    });
  });

  it('never carries the question or the answer text', () => {
    const failure = failureOf(
      question({ question: 'SECRET-QUESTION-TEXT', answerSnippet: 'SECRET-SNIPPET' }),
      observation({
        coverage: 'NOT_FOUND',
        citedSectionIds: [],
        sentSectionTexts: { s1: 'SECRET-SECTION-TEXT SECRET-SNIPPET' },
      }),
    );

    expect(JSON.stringify(failure)).not.toMatch(/SECRET/);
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

  it('records a parse failure with the reason and no declared coverage', () => {
    const outcome = classifyFailure(
      question({ id: 'q7', group: 'validate', expectedActionIds: ['a1'] }),
      { stage: 'parse', error: new Error('cut'), ...failure },
    );

    expect(outcome).toMatchObject({
      kind: 'scored',
      scored: {
        outputTokens: 9,
        group: 'validate',
        failure: {
          id: 'q7',
          group: 'validate',
          layer: 'harness',
          reasons: ['unparseable-answer'],
          expectedCoverage: 'ANSWERED',
          declaredCoverage: null,
          expectedSectionIds: ['s1'],
          citedSectionIds: [],
          expectedActionIds: ['a1'],
          chosenActionIds: [],
          isEverySectionSent: true,
          isAnswerSnippetFound: null,
        },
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
