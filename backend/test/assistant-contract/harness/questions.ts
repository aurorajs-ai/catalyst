import { QUESTION_GROUPS, type ContractQuestion } from './scoring.js';

/**
 * Checks the parsed `questions.<lang>.json`. The group is declared by the author, never inferred,
 * so a row without a valid one fails the load instead of landing in a default group.
 */
export function loadQuestions(rows: unknown): ContractQuestion[] {
  if (!Array.isArray(rows)) throw new Error('The questions file must hold an array.');

  for (const row of rows as { id?: unknown; group?: unknown }[]) {
    if (!QUESTION_GROUPS.includes(row.group as never)) {
      const allowed = QUESTION_GROUPS.map((group) => `"${group}"`).join(' or ');
      throw new Error(`Question ${String(row.id)} needs a group: ${allowed}.`);
    }
  }

  return rows as ContractQuestion[];
}
