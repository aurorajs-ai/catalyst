import {
  scoreCase,
  summarize,
  type ContractObservation,
  type ContractQuestion,
} from './scoring.js';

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
      failedIds: ['b', 'c'],
      passedIds: ['a', 'd'],
      averageInputTokens: 150,
    });
  });

  it('is empty-safe', () => {
    expect(summarize([])).toMatchObject({ total: 0, accuracy: 0, averageInputTokens: 0 });
  });
});
