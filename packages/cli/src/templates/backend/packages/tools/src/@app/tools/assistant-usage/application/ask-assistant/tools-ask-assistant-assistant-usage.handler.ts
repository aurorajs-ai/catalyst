import {
  ToolsAssistantConversationCoverageEnum,
  ToolsCreateAssistantConversationInput,
} from '@api/graphql.js';
import {
  ToolsCreateAssistantTurnService,
  ToolsGetAssistantConversationWindowService,
} from '@app/tools/assistant-conversation/index.js';
import { ToolsKeyValueConfigService } from '@app/tools/key-value/shared/services/index.js';
import { ManualSectionReader } from '@aurora/modules/manual/domain/index.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import {
  TOOLS_ASSISTANT_MODEL,
  ToolsAssistantModelError,
  type ToolsAssistantModel,
  type ToolsAssistantModelOutput,
  type ToolsAssistantModelTurn,
  type ToolsAssistantModelUsage,
} from '../../domain/tools-assistant-model.port.js';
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

const KEY_MAX_QUESTION_LENGTH = 'tools.assistant.maxQuestionLength';

/** Length of the `lang` column of the turn table. */
const MAX_LANG_LENGTH = 10;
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
}

/** Taken from the token by the transport, never from the payload. */
export interface ToolsAskAssistantPrincipal {
  accountId: string;
  roleIds: string[];
  permissions: string[];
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
  }[];
}

/**
 * One handler for both transports (HR-FLOWS-001). Neither this class nor the adapter logs the
 * question or the answer: a failure logs the turn id, which is enough to find the turn.
 *
 * @rule BR-TOOLS-ASSISTANT-USAGE-001 — a refused quota never reaches the provider, and every call
 *   that did reach it is recorded, also when the answer declines the question.
 * @rule BR-TOOLS-ASSISTANT-USAGE-002 — only actions the sections declare and the principal may open
 *   are offered; a choice outside them is dropped and the answer is still returned.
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

  async main(
    payload: ToolsAskAssistantPayload,
    principal: ToolsAskAssistantPrincipal,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAskAssistantResult> {
    const turnId = randomUUID();

    this.assertInput(payload);
    await this.assertQuestionLength(payload.question);
    await this.assertAllowed(principal);

    const sections = await this.sectionReader.read({
      lang: payload.lang,
      sectionIds: payload.sectionIds.slice(0, MAX_ASSISTANT_SECTIONS),
      permissions: principal.permissions,
    });
    const offeredActions = new Map(
      sections.flatMap((section) => section.actions).map((action) => [action.id, action]),
    );

    const previousTurns = await this.readPreviousTurns(principal.accountId, payload.conversationId);

    const output = await this.askModel(turnId, principal.accountId, {
      question: payload.question,
      lang: payload.lang,
      sections: sections.map(({ id, title, text, screen, route, linkedFrom }) => ({
        id,
        title,
        text,
        screen,
        route,
        linkedFrom,
      })),
      actions: [...offeredActions.values()].map(({ id, label, kind }) => ({ id, label, kind })),
      previousTurns,
    });

    await this.quota.record(principal.accountId, output.usage);

    const sentSections = new Map(sections.map((section) => [section.id, section]));
    const citedSectionIds = unique(output.citedSectionIds).filter((id) => sentSections.has(id));
    const chosenActions = unique(output.chosenActions.map(({ actionId }) => actionId))
      .map((id) => offeredActions.get(id))
      .filter((action) => action !== undefined);

    const turn: ToolsCreateAssistantConversationInput = {
      id: turnId,
      accountId: principal.accountId,
      conversationId: payload.conversationId,
      lang: payload.lang,
      question: payload.question,
      answer: output.answer,
      coverage: ToolsAssistantConversationCoverageEnum[output.coverage],
      sentSectionIds: [...sentSections.keys()],
      citedSectionIds,
      inputTokens: output.usage.inputTokens,
      outputTokens: output.usage.outputTokens,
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
      actions: chosenActions.map((action) => ({
        actionId: action.id,
        label: action.label,
        route: action.route,
        kind: action.kind,
        tourId: action.tourId ?? null,
      })),
    };
  }

  // The turn row would reject these after the provider was already called and billed.
  private assertInput({ conversationId, lang }: ToolsAskAssistantPayload): void {
    if (!UUID_PATTERN.test(conversationId) || lang.length > MAX_LANG_LENGTH) {
      throw toolsAssistantInvalidInput();
    }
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

  private async askModel(
    turnId: string,
    accountId: string,
    input: Parameters<ToolsAssistantModel['ask']>[0],
  ): Promise<ToolsAssistantModelOutput> {
    try {
      return await this.model.ask(input);
    } catch (error) {
      // Only an error that says the provider already spent tokens is billed; anything else spent none.
      const usage: ToolsAssistantModelUsage | undefined =
        error instanceof ToolsAssistantModelError ? error.usage : undefined;
      if (usage) await this.quota.record(accountId, usage);

      // Only the adapter's own errors carry a log-safe message; any other message may echo the question.
      const detail =
        error instanceof ToolsAssistantModelError
          ? `${error.name}: ${error.message}`
          : error instanceof Error
            ? error.name
            : 'unknown';
      this.logger.error(`Assistant turn ${turnId} failed at the provider (${detail})`);
      throw toolsAssistantProvider();
    }
  }
}

const unique = <T>(items: T[]): T[] => [...new Set(items)];
