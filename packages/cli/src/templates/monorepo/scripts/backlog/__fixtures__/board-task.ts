import type { BoardTask } from '../task-view.js';

/** A board task with every field empty: a test states only the ones that it is about. */
export const boardTask = (overrides: Partial<BoardTask> = {}): BoardTask => ({
  id: 'T-9',
  title: 'A task',
  status: 'To Do',
  priority: null,
  assignees: [],
  labels: [],
  parentTaskId: null,
  dependencyGraph: { nodes: [], edges: [] },
  createdAt: null,
  updatedAt: null,
  description: null,
  implementationNotes: null,
  acceptanceCriteria: [],
  definitionOfDone: [],
  comments: [],
  questions: [],
  ...overrides,
});

/** `- [x] text` / `- [ ] text` lines as the checklist that the CLI reports, numbered from 1. */
export const checklist = (...lines: string[]): BoardTask['acceptanceCriteria'] =>
  lines.map((line, position) => ({
    index: position + 1,
    text: line.slice('- [x] '.length),
    checked: line.startsWith('- [x]'),
  }));
