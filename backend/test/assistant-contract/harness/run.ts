import {
  ToolsAssistantModelError,
  type ToolsAssistantModel,
} from '@app/tools/assistant-usage/domain/index.js';
import {
  toolsAssistantBuildModelMessages,
  toolsAssistantReadOpenScreen,
} from '@app/tools/assistant-usage/shared/index.js';
import {
  ManualCatalogSectionReader,
  ManualSearchHandler,
} from '@aurora/modules/manual/application/index.js';
import type { ManualLanguage, ManualSearchEngine } from '@aurora/modules/manual/domain/index.js';
import { classifyFailure, type QuestionOutcome } from './outcome.js';
import {
  scoreCase,
  type ContractObservation,
  type ContractQuestion,
  type ScoredCase,
} from './scoring.js';

const PARALLEL_CALLS = 4;

export interface RunOptions {
  /** Any adapter of the port: the suite measures the text contract, not one provider. */
  model: ToolsAssistantModel;
  lang: string;
  search: ManualSearchEngine;
  language: ManualLanguage;
  questions: ContractQuestion[];
  /** Sections sent per question: the first `candidates` hits of the manual search. */
  candidates: number;
}

/**
 * Asks the model through the port: the suite exercises the prompt, the output schema and the
 * parser of the adapter it is given, not the quota. The principal is assumed to hold every permission, so no section or action is filtered.
 */
export async function runQuestions(options: RunOptions): Promise<RunResult> {
  const outcomes: QuestionOutcome[] = [];

  for (let start = 0; start < options.questions.length; start += PARALLEL_CALLS) {
    const chunk = options.questions.slice(start, start + PARALLEL_CALLS);
    outcomes.push(...(await Promise.all(chunk.map((question) => runQuestion(options, question)))));
  }

  return {
    scored: outcomes.flatMap((outcome) => (outcome.kind === 'scored' ? [outcome.scored] : [])),
    errors: outcomes.flatMap((outcome) =>
      outcome.kind === 'error' ? [{ id: outcome.id, errorName: outcome.errorName }] : [],
    ),
  };
}

export interface RunResult {
  scored: ScoredCase[];
  /** Questions the provider never answered; reported apart, not counted as model failures. */
  errors: { id: string; errorName: string }[];
}

// A failure of one question must not abort a paid run: it becomes an outcome, never a throw.
async function runQuestion(
  options: RunOptions,
  question: ContractQuestion,
): Promise<QuestionOutcome> {
  // The production handler, so the open screen ranks first exactly as in the chat, and the
  // production reader, so the sections sent include the one-hop expansion of their links.
  const catalog = { get: () => options.language } as never;
  const permissions = options.language.sections.flatMap(({ permission }) => permission ?? []);
  const hits = await new ManualSearchHandler(catalog, options.search).main({
    lang: options.lang,
    query: question.question,
    permissions,
    isFailureLogged: false,
    ...(question.route ? { route: question.route } : {}),
  });
  const sent = await new ManualCatalogSectionReader(catalog).read({
    lang: options.lang,
    sectionIds: hits.slice(0, options.candidates).map(({ id }) => id),
    permissions,
  });
  const offered = new Map(
    sent.flatMap((section) => section.actions).map((action) => [action.id, action]),
  );

  const sentSectionIds = sent.map(({ id }) => id);

  let answer;
  try {
    answer = await options.model.ask({
      question: question.question,
      lang: options.lang,
      channel: 'text',
      sections: sent.map(({ id, title, text, screen, route, navPath, linkedFrom }) => ({
        id,
        title,
        text,
        screen,
        route,
        navPath,
        linkedFrom,
      })),
      actions: [...offered.values()].map(({ id, label, kind, prefill }) => ({
        id,
        label,
        kind,
        prefill,
      })),
      form: null,
      screen: null,
      // The production resolution, so the model learns the open screen exactly as in the chat.
      openScreen: toolsAssistantReadOpenScreen(question.route, sent),
      previousTurns: [],
    });
  } catch (error) {
    // The port sets `usage` only when the provider already spent tokens: an answer it could not use.
    if (error instanceof ToolsAssistantModelError && error.usage) {
      return classifyFailure(question, {
        stage: 'parse',
        error,
        sentSectionIds,
        usage: error.usage,
      });
    }
    return classifyFailure(question, { stage: 'api', error, sentSectionIds });
  }

  const observed: ContractObservation = {
    coverage: answer.coverage,
    sentSectionIds,
    citedSectionIds: answer.citedSectionIds.filter((id) => sentSectionIds.includes(id)),
    chosenActionIds: answer.chosenActions
      .map(({ actionId }) => actionId)
      .filter((id) => offered.has(id)),
    sentSectionTexts: Object.fromEntries(sent.map(({ id, text }) => [id, text])),
    inputTokens: answer.usage.inputTokens,
    outputTokens: answer.usage.outputTokens,
  };

  return { kind: 'scored', scored: scoreCase(question, observed) };
}

/** The system prompt every adapter sends, read from the shared builder. */
export const productionSystemPrompt = (): string =>
  toolsAssistantBuildModelMessages({
    question: '',
    lang: 'es',
    channel: 'text',
    sections: [],
    actions: [],
    form: null,
    screen: null,
    openScreen: null,
    previousTurns: [],
  }).system;
