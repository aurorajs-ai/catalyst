import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadQuestions } from './questions.js';

const row = (overrides: Record<string, unknown> = {}) => ({
  id: 'q1',
  question: 'text',
  expectedCoverage: 'ANSWERED',
  expectedSectionIds: ['s1'],
  expectedActionIds: [],
  group: 'tune',
  ...overrides,
});

describe('loadQuestions', () => {
  it('returns the questions with the group they declare', () => {
    const questions = loadQuestions([row(), row({ id: 'q2', group: 'validate' })]);

    expect(questions.map(({ id, group }) => [id, group])).toEqual([
      ['q1', 'tune'],
      ['q2', 'validate'],
    ]);
  });

  it.each([
    ['missing', undefined],
    ['unknown', 'holdout'],
    ['not a string', 1],
  ])('fails the load naming the question when the group is %s', (_label, group) => {
    expect(() => loadQuestions([row(), row({ id: 'q2', group })])).toThrow(
      /Question q2.*group.*"tune".*"validate"/,
    );
  });
});

describe('questions.es.json', () => {
  const questions = loadQuestions(
    JSON.parse(readFileSync(join(import.meta.dirname, '..', 'questions.es.json'), 'utf8')),
  );
  const count = (predicate: (coverage: string) => boolean, group: string) =>
    questions.filter((q) => q.group === group && predicate(q.expectedCoverage)).length;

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
