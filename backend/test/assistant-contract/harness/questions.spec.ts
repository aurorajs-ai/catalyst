import { toolsCheckAgentValues } from '@app/tools/agent/shared/functions/tools-check-agent-values.function.js';
import { toolsParseAgentCaseFile } from '@app/tools/agent/shared/functions/tools-parse-agent-case-file.function.js';
import { TOOLS_ASSISTANT_AGENT } from '@app/tools/agents/index.js';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadQuestions } from './questions.js';

const testCase = (name: string, startingData: Record<string, unknown> = {}) => ({
  name,
  startingData: { question: 'text', lang: 'es', group: 'tune', ...startingData },
  expectedValues: {
    coverage: 'ANSWERED',
    citedSectionIds: ['s1'],
    chosenActions: [{ actionId: 'a1' }],
  },
});

describe('loadQuestions', () => {
  it('reads each case of the file as a question of the contract', () => {
    const outOfScope = {
      ...testCase('q2', { group: 'validate', route: '/a/b', answerSnippet: 'snippet' }),
      expectedValues: { coverage: 'NOT_FOUND', chosenActions: [] },
    };

    expect(loadQuestions({ cases: [testCase('q1'), outOfScope] })).toEqual([
      {
        id: 'q1',
        question: 'text',
        group: 'tune',
        expectedCoverage: 'ANSWERED',
        expectedSectionIds: ['s1'],
        expectedActionIds: ['a1'],
      },
      {
        id: 'q2',
        question: 'text',
        group: 'validate',
        route: '/a/b',
        answerSnippet: 'snippet',
        expectedCoverage: 'NOT_FOUND',
        expectedSectionIds: [],
        expectedActionIds: [],
      },
    ]);
  });

  it.each([
    ['missing', undefined],
    ['unknown', 'holdout'],
    ['not a string', 1],
  ])('fails the load naming the question when the group is %s', (_label, group) => {
    expect(() => loadQuestions({ cases: [testCase('q1'), testCase('q2', { group })] })).toThrow(
      /Question q2.*group.*"tune".*"validate"/,
    );
  });
});

describe('questions.es.json', () => {
  const source = readFileSync(join(import.meta.dirname, '..', 'questions.es.json'), 'utf8');
  const questions = loadQuestions(JSON.parse(source));
  const count = (predicate: (coverage: string) => boolean, group: string) =>
    questions.filter((q) => q.group === group && predicate(q.expectedCoverage)).length;

  it('is a case file of the assistant agent that the application can load', () => {
    const file = toolsParseAgentCaseFile(source);

    expect(file).toMatchObject({ code: 'assistant', boundedContext: 'tools', major: 1 });
    for (const { expectedValues } of file.cases) {
      expect(() =>
        toolsCheckAgentValues(expectedValues, TOOLS_ASSISTANT_AGENT as never),
      ).not.toThrow();
    }
  });

  it('splits about two thirds to tune and one third to validate', () => {
    const tune = count(() => true, 'tune');
    const validate = count(() => true, 'validate');

    expect(tune + validate).toBe(questions.length);
    expect(tune / questions.length).toBeGreaterThan(0.55);
    expect(tune / questions.length).toBeLessThan(0.75);
  });

  it('keeps both in-scope and out-of-scope questions in each group', () => {
    for (const group of ['tune', 'validate']) {
      expect(count((coverage) => coverage !== 'NOT_FOUND', group)).toBeGreaterThan(0);
      expect(count((coverage) => coverage === 'NOT_FOUND', group)).toBeGreaterThan(0);
    }
  });

  it('keeps every kind of question with more than one row in both groups', () => {
    const kinds = new Map<string, typeof questions>();
    for (const q of questions) {
      const kind = q.id.split('-')[0];
      kinds.set(kind, [...(kinds.get(kind) ?? []), q]);
    }

    for (const [kind, rows] of kinds) {
      if (rows.length < 2) continue;
      expect(new Set(rows.map(({ group }) => group)), kind).toEqual(new Set(['tune', 'validate']));
    }
  });

  it('expects a PARTIAL answer citing the screen for the business-data question', () => {
    expect(questions.find(({ id }) => id === 'out-invoices')).toMatchObject({
      expectedCoverage: 'PARTIAL',
      expectedSectionIds: ['business-partner-portal.purchase-invoice-header.intro'],
      expectedActionIds: ['open-purchase-invoices'],
    });
  });

  it('puts the known failures where the tuning needs them', () => {
    const groupOf = (id: string) => questions.find((q) => q.id === id)?.group;
    const validate = ['create-inactive', 'process-new-user'];
    const tune = [
      'list-secret-search',
      'create-steps',
      'create-register',
      'secret-how',
      'process-grant-access',
      'out-invoices',
    ];

    expect(validate.map(groupOf)).toEqual(['validate', 'validate']);
    expect(tune.map(groupOf)).toEqual(tune.map(() => 'tune'));
  });
});
