import { QUESTION_GROUPS, type ContractCoverage, type ContractQuestion } from './scoring.js';

/** The parts of a case of the assistant agent the contract reads. */
interface QuestionCase {
  name: string;
  startingData: {
    question: string;
    group?: unknown;
    route?: string;
    answerSnippet?: string;
  };
  expectedValues: {
    coverage: ContractCoverage;
    /** Absent for `NOT_FOUND`: a case cannot expect that nothing is cited. */
    citedSectionIds?: string[];
    chosenActions: { actionId: string }[];
  };
}

/**
 * Reads `questions.<lang>.json`, the case file of the assistant agent, as the questions of the
 * contract. The group is declared by the author, never inferred, so a case without a valid one
 * fails the load instead of landing in a default group.
 */
export function loadQuestions(file: unknown): ContractQuestion[] {
  const { cases } = file as { cases?: QuestionCase[] };
  if (!Array.isArray(cases)) throw new Error('The questions file must hold a list of cases.');

  return cases.map(({ name, startingData, expectedValues }) => {
    const { question, group, route, answerSnippet } = startingData;
    if (!QUESTION_GROUPS.includes(group as never)) {
      const allowed = QUESTION_GROUPS.map((value) => `"${value}"`).join(' or ');
      throw new Error(`Question ${name} needs a group: ${allowed}.`);
    }

    return {
      id: name,
      question,
      group: group as ContractQuestion['group'],
      ...(route ? { route } : {}),
      ...(answerSnippet ? { answerSnippet } : {}),
      expectedCoverage: expectedValues.coverage,
      expectedSectionIds: expectedValues.citedSectionIds ?? [],
      expectedActionIds: expectedValues.chosenActions.map(({ actionId }) => actionId),
    };
  });
}
