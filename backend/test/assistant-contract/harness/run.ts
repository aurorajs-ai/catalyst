import Anthropic from '@anthropic-ai/sdk';
import {
  toolsAnthropicBuildAssistantRequest,
  toolsAnthropicParseAssistantAnswer,
} from '@app/tools/anthropic/shared/index.js';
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
  client: Anthropic;
  model: string;
  lang: string;
  search: ManualSearchEngine;
  language: ManualLanguage;
  questions: ContractQuestion[];
  /** Sections sent per question: the first `candidates` hits of the manual search. */
  candidates: number;
  /** Replaces the adapter's system prompt (instruction ablation). */
  system?: string;
}

/**
 * Builds the request with the production builder and sends it through the SDK directly: the suite
 * exercises the prompt, the output schema and the parser, not the key-value plumbing or the quota.
 * The principal is assumed to hold every permission, so no section or action is filtered.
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

  const request = toolsAnthropicBuildAssistantRequest(
    {
      question: question.question,
      lang: options.lang,
      sections: sent.map(({ id, title, text, screen, route, linkedFrom }) => ({
        id,
        title,
        text,
        screen,
        route,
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
      previousTurns: [],
    },
    options.model,
  );
  const sentSectionIds = sent.map(({ id }) => id);

  let message: Anthropic.Message;
  try {
    message = await options.client.messages.create({
      ...request,
      ...(options.system ? { system: options.system } : {}),
    });
  } catch (error) {
    return classifyFailure(question, { stage: 'api', error, sentSectionIds });
  }
  const usage = {
    inputTokens: message.usage.input_tokens,
    outputTokens: message.usage.output_tokens,
  };

  try {
    const text = message.content.find((block) => block.type === 'text');
    if (!text || text.type !== 'text') throw new Error(`No text block for ${question.id}`);
    const answer = toolsAnthropicParseAssistantAnswer(text.text);

    const observed: ContractObservation = {
      coverage: answer.coverage,
      sentSectionIds,
      citedSectionIds: answer.citedSectionIds.filter((id) => sentSectionIds.includes(id)),
      chosenActionIds: answer.chosenActions
        .map(({ actionId }) => actionId)
        .filter((id) => offered.has(id)),
      sentSectionTexts: Object.fromEntries(sent.map(({ id, text }) => [id, text])),
      inputTokens: usage.inputTokens,
      outputTokens: usage.outputTokens,
    };

    return { kind: 'scored', scored: scoreCase(question, observed) };
  } catch (error) {
    return classifyFailure(question, { stage: 'parse', error, sentSectionIds, usage });
  }
}

/** The system prompt the adapter sends, read from the production builder. */
export const productionSystemPrompt = (): string => {
  const { system } = toolsAnthropicBuildAssistantRequest(
    {
      question: '',
      lang: 'es',
      sections: [],
      actions: [],
      form: null,
      screen: null,
      previousTurns: [],
    },
    'unused',
  );
  if (typeof system !== 'string') throw new Error('The system prompt is expected to be a string');
  return system;
};
