import {
  ToolsAssistantConversationCoverageEnum,
  ToolsAssistantConversationModelHostingEnum,
  ToolsCreateAssistantConversationInput,
} from '@api/graphql.js';
import {
  ToolsCreateAssistantTurnService,
  ToolsGetAssistantConversationWindowService,
} from '@app/tools/assistant-conversation/index.js';
import { ToolsKeyValueConfigService } from '@app/tools/key-value/shared/services/index.js';
import {
  ManualSectionReader,
  type ManualReadSection,
} from '@aurora/modules/manual/domain/index.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import {
  TOOLS_ASSISTANT_MODEL,
  ToolsAssistantModelError,
  type ToolsAssistantChannel,
  type ToolsAssistantModel,
  type ToolsAssistantModelFieldValue,
  type ToolsAssistantModelForm,
  type ToolsAssistantModelInput,
  type ToolsAssistantModelOutput,
  type ToolsAssistantModelTurn,
  type ToolsAssistantModelUsage,
} from '../../domain/tools-assistant-model.port.js';
import { toolsAssistantReadOpenScreen } from '../../shared/index.js';
import {
  ASSISTANT_QUOTA_VERDICT,
  ToolsAssistantQuotaService,
} from '../quota/tools-assistant-quota.service.js';
import {
  toolsAssistantAccountLimit,
  toolsAssistantDisabled,
  toolsAssistantGlobalCap,
  toolsAssistantInvalidInput,
  toolsAssistantProvider,
  toolsAssistantQuestionTooLong,
  toolsAssistantTurnNotStored,
} from './tools-assistant-errors.function.js';
import { toolsAssistantEstimateModelCost } from './tools-assistant-model-cost.function.js';
import { toolsAssistantReadScreen } from './tools-assistant-read-screen.function.js';

const KEY_MAX_QUESTION_LENGTH = 'tools.assistant.maxQuestionLength';
const KEY_MODELS = 'tools.assistant.models';

/** Length of the `lang` column of the turn table. */
const MAX_LANG_LENGTH = 10;
/** Longest route the model receives: like every client context it travels, it is bounded. */
const MAX_ROUTE_LENGTH = 200;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Most sections the model receives in one question: input tokens grow with every section. */
export const MAX_ASSISTANT_SECTIONS = 10;

/** Most earlier turns of the conversation the model receives: input tokens grow with every turn. */
export const MAX_ASSISTANT_PREVIOUS_TURNS = 5;

export interface ToolsAskAssistantPayload {
  lang: string;
  /** Groups the turns of one chat; it carries no meaning for the model. */
  conversationId: string;
  question: string;
  sectionIds: string[];
  /** The form the user has open; absent for a question asked outside a form. */
  form?: unknown;
  /** What the screen the user has open shows; absent when it publishes no context. */
  screen?: unknown;
  /** Path of the screen on display; absent when the question is not asked from a screen. */
  route?: unknown;
}

/** Taken from the token by the transport, never from the payload. */
export interface ToolsAskAssistantPrincipal {
  accountId: string;
  accountUsername: string;
  roleIds: string[];
  permissions: string[];
}

/** What `prepare` hands to the model call and to `finish`; never leaves the server. */
export interface ToolsAskAssistantPrepared {
  turnId: string;
  conversationId: string;
  modelInput: ToolsAssistantModelInput;
  sections: ManualReadSection[];
  offeredActions: Map<string, ManualReadSection['actions'][number]>;
  form: ToolsAssistantModelForm | null;
  /** The `tools.assistant.models` value, read before any spend; `finish` prices the turn with it. */
  modelsTable: unknown;
}

export interface ToolsAskAssistantResult {
  turnId: string;
  answer: string;
  coverage: ToolsAssistantConversationCoverageEnum;
  citations: { sectionId: string; chapterId: string; title: string }[];
  actions: {
    actionId: string;
    label: string;
    route: string;
    kind: 'open' | 'create';
    tourId: string | null;
    detailMode: 'view' | 'dialog' | null;
    prefill: ToolsAssistantModelFieldValue[];
  }[];
  formWrites: ToolsAssistantModelFieldValue[];
  focusField: string | null;
}

/**
 * One handler for both transports (HR-FLOWS-001). Neither this class nor the adapter logs the
 * question or the answer: a failure logs the turn id, which is enough to find the turn.
 *
 * @rule BR-TOOLS-ASSISTANT-USAGE-001 — a refused quota never reaches the provider, and every call
 *   that did reach it is recorded, also when the answer declines the question.
 * @rule BR-TOOLS-ASSISTANT-USAGE-004 — only actions the sections declare and the principal may open
 *   are offered; a choice outside them is dropped and the answer is still returned. An action
 *   returns only the prefill values of the fields its declaration lists.
 * @rule BR-TOOLS-ASSISTANT-USAGE-005 — the snapshot of the open form travels to the provider and is
 *   never stored or logged; writes and focus survive only for fields the snapshot holds. The screen
 *   context is validated here, before the quota, and is likewise never stored or logged.
 */
@Injectable()
export class ToolsAskAssistantAssistantUsageHandler {
  private readonly logger = new Logger(ToolsAskAssistantAssistantUsageHandler.name);

  constructor(
    private readonly quota: ToolsAssistantQuotaService,
    private readonly sectionReader: ManualSectionReader,
    @Inject(TOOLS_ASSISTANT_MODEL) private readonly model: ToolsAssistantModel,
    private readonly turns: ToolsCreateAssistantTurnService,
    private readonly conversationWindow: ToolsGetAssistantConversationWindowService,
    private readonly keyValueConfig: ToolsKeyValueConfigService,
  ) {}

  /** The typed question (GraphQL and REST): prepare, ask the model once, finish. */
  async main(
    payload: ToolsAskAssistantPayload,
    principal: ToolsAskAssistantPrincipal,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAskAssistantResult> {
    const prepared = await this.prepare(payload, principal, 'text');

    let output: ToolsAssistantModelOutput;
    try {
      output = await this.model.ask(prepared.modelInput);
    } catch (error) {
      return this.recordFailure(prepared, error, principal);
    }

    return this.finish(prepared, output, principal, handlerMeta);
  }

  /**
   * Everything up to the model call, in the order that spends nothing before it is safe: form,
   * screen, question length, quota, sections, offered actions, previous turns. Throws the errors
   * of the ask; the model, the ledger and the turn table are untouched.
   *
   * @rule BR-TOOLS-ASSISTANT-USAGE-001 — a refused quota stops here, before the provider.
   * @rule BR-TOOLS-ASSISTANT-USAGE-003 — the window of previous turns is read with the account of
   *   the token.
   * @rule BR-TOOLS-ASSISTANT-USAGE-005 — the form snapshot is validated here and never stored.
   * @rule BR-TOOLS-ASSISTANT-USAGE-006 — the screen context is validated here, before the quota.
   */
  async prepare(
    payload: ToolsAskAssistantPayload,
    principal: ToolsAskAssistantPrincipal,
    channel: ToolsAssistantChannel,
  ): Promise<ToolsAskAssistantPrepared> {
    const turnId = randomUUID();

    const form = this.readForm(payload);
    const route = readRoute(payload.route);
    const screen = toolsAssistantReadScreen(payload.screen);
    await this.assertQuestionLength(payload.question);
    await this.assertAllowed(principal);
    // Read before any spend: a malformed hand-edited table must fail the question, not bill it.
    const modelsTable = await this.keyValueConfig.getKeyValue(KEY_MODELS);

    const sections = await this.sectionReader.read({
      lang: payload.lang,
      sectionIds: payload.sectionIds.slice(0, MAX_ASSISTANT_SECTIONS),
      permissions: principal.permissions,
    });
    const offeredActions = new Map(
      sections.flatMap((section) => section.actions).map((action) => [action.id, action]),
    );

    const previousTurns = await this.readPreviousTurns(principal.accountId, payload.conversationId);

    return {
      turnId,
      conversationId: payload.conversationId,
      modelInput: {
        question: payload.question,
        lang: payload.lang,
        channel,
        sections: sections.map(({ id, title, text, screen, route, navPath, linkedFrom }) => ({
          id,
          title,
          text,
          screen,
          route,
          navPath,
          linkedFrom,
        })),
        actions: [...offeredActions.values()].map(({ id, label, kind, prefill }) => ({
          id,
          label,
          kind,
          prefill,
        })),
        form,
        screen,
        openScreen: toolsAssistantReadOpenScreen(route, sections),
        previousTurns,
      },
      sections,
      offeredActions,
      form,
      modelsTable,
    };
  }

  /**
   * What follows a complete model answer: record its usage, drop whatever the sections and the form
   * do not back, store the turn and build the result.
   *
   * @rule BR-TOOLS-ASSISTANT-USAGE-001 — the usage of the call is recorded also when the answer
   *   declines the question.
   * @rule BR-TOOLS-ASSISTANT-USAGE-004 — only offered actions survive, with the prefill fields
   *   their declaration lists; a choice outside them is dropped and the answer is still returned.
   * @rule BR-TOOLS-ASSISTANT-USAGE-005 — writes and focus survive only for fields of the snapshot.
   */
  async finish(
    prepared: ToolsAskAssistantPrepared,
    output: ToolsAssistantModelOutput,
    principal: ToolsAskAssistantPrincipal,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAskAssistantResult> {
    const { turnId, modelInput, sections, offeredActions, form, modelsTable } = prepared;

    await this.quota.record(
      { id: principal.accountId, username: principal.accountUsername },
      output.usage,
    );

    const sentSections = new Map(sections.map((section) => [section.id, section]));
    const citedSectionIds = unique(output.citedSectionIds).filter((id) => sentSections.has(id));
    const chosenActions = uniqueBy(output.chosenActions, ({ actionId }) => actionId).flatMap(
      ({ actionId, prefill }) => {
        const action = offeredActions.get(actionId);
        if (!action) return [];
        const fillable = new Set(action.prefill.map(({ field }) => field));
        return [{ action, prefill: prefill.filter(({ field }) => fillable.has(field)) }];
      },
    );
    const snapshotFields = new Set(form?.fields.map(({ name }) => name));
    const { hosting, estimatedCost } = toolsAssistantEstimateModelCost(
      modelsTable,
      output.model,
      output.usage,
    );

    const turn: ToolsCreateAssistantConversationInput = {
      id: turnId,
      accountId: principal.accountId,
      accountUsername: principal.accountUsername,
      conversationId: prepared.conversationId,
      lang: modelInput.lang,
      question: modelInput.question,
      answer: output.answer,
      coverage: ToolsAssistantConversationCoverageEnum[output.coverage],
      sentSectionIds: [...sentSections.keys()],
      citedSectionIds,
      inputTokens: output.usage.inputTokens,
      outputTokens: output.usage.outputTokens,
      model: output.model,
      modelHosting: hosting ? ToolsAssistantConversationModelHostingEnum[hosting] : null,
      estimatedCost,
      offeredActionIds: [...offeredActions.keys()],
      isTourCompleted: false,
    };
    await this.storeTurn(turn, handlerMeta);

    return {
      turnId,
      answer: output.answer,
      coverage: turn.coverage,
      citations: citedSectionIds.map((id) => {
        const { chapterId, title } = sentSections.get(id)!;
        return { sectionId: id, chapterId, title };
      }),
      actions: chosenActions.map(({ action, prefill }) => ({
        actionId: action.id,
        label: action.label,
        route: action.route,
        kind: action.kind,
        tourId: action.tourId ?? null,
        detailMode: action.detailMode ?? null,
        prefill,
      })),
      formWrites: output.formWrites.filter(({ field }) => snapshotFields.has(field)),
      focusField: output.focusFields.find((field) => snapshotFields.has(field)) ?? null,
    };
  }

  /**
   * A model call that failed: bills the usage the error carries and throws the provider error. Only
   * an error that says the provider already spent tokens is billed; anything else spent none.
   *
   * @rule BR-TOOLS-ASSISTANT-USAGE-001 — usage the provider reported is recorded on failure too.
   */
  async recordFailure(
    prepared: ToolsAskAssistantPrepared,
    error: unknown,
    principal: ToolsAskAssistantPrincipal,
  ): Promise<never> {
    const usage: ToolsAssistantModelUsage | undefined =
      error instanceof ToolsAssistantModelError ? error.usage : undefined;
    if (usage) {
      await this.quota.record(
        { id: principal.accountId, username: principal.accountUsername },
        usage,
      );
    }

    // Only the adapter's own errors carry a log-safe message; any other message may echo the question.
    const detail =
      error instanceof ToolsAssistantModelError
        ? `${error.name}: ${error.message}`
        : error instanceof Error
          ? error.name
          : 'unknown';
    this.logger.error(`Assistant turn ${prepared.turnId} failed at the provider (${detail})`);
    throw toolsAssistantProvider();
  }

  // The turn row would reject conversationId and lang after the provider was already called and
  // billed. The form has no class-validator on REST, so its shape is checked here for both transports.
  private readForm({
    conversationId,
    lang,
    form,
  }: ToolsAskAssistantPayload): ToolsAssistantModelForm | null {
    if (!UUID_PATTERN.test(conversationId) || lang.length > MAX_LANG_LENGTH) {
      throw toolsAssistantInvalidInput();
    }
    if (form === undefined || form === null) return null;
    if (!isFormSnapshot(form)) throw toolsAssistantInvalidInput();
    return form;
  }

  // First, before the quota and the provider: a refused question spends and stores nothing. A null
  // limit means none: the configuration declares it, the framework does not invent one.
  private async assertQuestionLength(question: string): Promise<void> {
    const limit = await this.keyValueConfig.getKeyValue(KEY_MAX_QUESTION_LENGTH);

    if (limit !== null && limit !== undefined && question.length > Number(limit)) {
      throw toolsAssistantQuestionTooLong(Number(limit));
    }
  }

  private async assertAllowed(principal: ToolsAskAssistantPrincipal): Promise<void> {
    const verdict = await this.quota.check({
      accountId: principal.accountId,
      roleIds: principal.roleIds,
    });

    if (verdict === ASSISTANT_QUOTA_VERDICT.DISABLED) throw toolsAssistantDisabled();
    if (verdict === ASSISTANT_QUOTA_VERDICT.GLOBAL_CAP) throw toolsAssistantGlobalCap();
    if (verdict === ASSISTANT_QUOTA_VERDICT.ACCOUNT_LIMIT) throw toolsAssistantAccountLimit();
  }

  /**
   * The model receives only the question and answer of the last turns of this conversation, read
   * with the account of the token: another account's `conversationId` yields no turns.
   *
   * @rule BR-TOOLS-ASSISTANT-USAGE-003
   */
  private async readPreviousTurns(
    accountId: string,
    conversationId: string,
  ): Promise<ToolsAssistantModelTurn[]> {
    return this.conversationWindow.main(accountId, conversationId, MAX_ASSISTANT_PREVIOUS_TURNS);
  }

  // The driver error embeds every bound parameter, question and answer included: only its name is logged.
  private async storeTurn(
    turn: ToolsCreateAssistantConversationInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    try {
      await this.turns.main(turn, handlerMeta);
    } catch (error) {
      this.logger.error(
        `Assistant turn ${turn.id} could not be stored (${error instanceof Error ? error.name : 'unknown'})`,
      );
      throw toolsAssistantTurnNotStored();
    }
  }
}

const unique = <T>(items: T[]): T[] => [...new Set(items)];

const uniqueBy = <T>(items: T[], key: (item: T) => string): T[] => {
  const seen = new Set<string>();
  return items.filter((item) => {
    const id = key(item);
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isStringList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string');

const isFormOption = (value: unknown): boolean =>
  isRecord(value) && typeof value.value === 'string' && typeof value.label === 'string';

const isFormField = (value: unknown): boolean =>
  isRecord(value) &&
  typeof value.name === 'string' &&
  typeof value.label === 'string' &&
  typeof value.kind === 'string' &&
  Array.isArray(value.options) &&
  value.options.every(isFormOption) &&
  typeof value.isMasked === 'boolean' &&
  typeof value.isDisabled === 'boolean' &&
  typeof value.isRequired === 'boolean' &&
  typeof value.isEmpty === 'boolean' &&
  isStringList(value.errors);

// A field `value` is free JSON (text, number, date, list, id), so it is not narrowed further.
const isFormSnapshot = (value: unknown): value is ToolsAssistantModelForm =>
  isRecord(value) &&
  typeof value.formId === 'string' &&
  typeof value.mode === 'string' &&
  Array.isArray(value.fields) &&
  value.fields.every(isFormField);

// REST has no class-validator: a route that is not a bounded string would reach the provider prompt.
function readRoute(route: unknown): string | undefined {
  if (route === undefined || route === null || route === '') return undefined;
  if (typeof route !== 'string' || route.length > MAX_ROUTE_LENGTH) {
    throw toolsAssistantInvalidInput();
  }
  return route;
}
