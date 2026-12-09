/**
 * Supplier-side adapter for the `IAutomationStateMachineTransitioner` port (add-configurable-state-machine,
 * design.md D6). Zero-leak variant: registered in `AutomationModule.providers`.
 *
 * Every read and write travels with the consumer's `options` (its transaction), so the history row
 * and the consumer's own `stateId` change commit or roll back together. A rejection is a translated
 * `BadRequestException` raised BEFORE the history write, so it leaves nothing behind.
 */
import { automationStateMachineBadRequest } from '@app/automation/shared/index.js';
import { AutomationCreateStateMachineHistoryService } from '@app/automation/state-machine-history/index.js';
import { AutomationFindStateMachineMachineService } from '@app/automation/state-machine-machine/index.js';
import { AutomationFindStateMachineStateService } from '@app/automation/state-machine-state/index.js';
import { AutomationFindStateMachineTransitionService } from '@app/automation/state-machine-transition/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import {
  CoreGetFallbackLangService,
  CoreI18nEmbeddedService,
  HandlerMeta,
  QueryStatement,
  RepositoryOptions,
  uuid,
} from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import type {
  AutomationStateMachineStateSnapshot,
  IAutomationStateMachineTransitioner,
} from '../ports/index.js';
import { toAutomationStateMachineStateSnapshot } from './automation-state-machine-state-snapshot.mapper.js';

@Injectable()
export class AutomationStateMachineTransitionerAdapter implements IAutomationStateMachineTransitioner {
  constructor(
    private readonly findMachineService: AutomationFindStateMachineMachineService,
    private readonly findStateService: AutomationFindStateMachineStateService,
    private readonly findTransitionService: AutomationFindStateMachineTransitionService,
    private readonly createHistoryService: AutomationCreateStateMachineHistoryService,
    private readonly i18nService: CoreI18nEmbeddedService,
    private readonly getFallbackLangService: CoreGetFallbackLangService,
  ) {}

  async enter(
    entityType: string,
    field: string,
    itemId: string,
    account: AuthenticatedAccount | null,
    options: RepositoryOptions,
  ): Promise<AutomationStateMachineStateSnapshot> {
    const handlerMeta = this.toHandlerMeta(options);
    const machineId = await this.resolveMachineId(entityType, field, handlerMeta);

    const initialState = await this.findStateService.main(
      {
        where: { machineId: { eq: machineId }, isInitial: { eq: true } },
        relations: { category: true },
      } satisfies QueryStatement,
      {},
      handlerMeta,
    );

    if (!initialState) {
      throw automationStateMachineBadRequest(
        'stateMachineInitialStateMissing',
        `The state machine "${entityType}" has no initial state`,
        { entityType },
      );
    }

    // An entry with no account is a system entry: recorded as automatic, like a system transition.
    await this.createHistoryService.main(
      {
        id: uuid(),
        machineId,
        itemId,
        fromStateId: null,
        toStateId: initialState.id,
        accountId: account?.id ?? null,
        isAutomatic: account === null,
      },
      handlerMeta,
    );

    return toAutomationStateMachineStateSnapshot(initialState);
  }

  async transition(
    entityType: string,
    field: string,
    itemId: string,
    fromStateId: string,
    toStateId: string,
    isAutomatic: boolean,
    account: AuthenticatedAccount | null,
    options: RepositoryOptions,
  ): Promise<AutomationStateMachineStateSnapshot> {
    const handlerMeta = this.toHandlerMeta(options);
    const machineId = await this.resolveMachineId(entityType, field, handlerMeta);

    const transition = await this.findTransitionService.main(
      {
        where: {
          machineId: { eq: machineId },
          fromStateId: { eq: fromStateId },
          toStateId: { eq: toStateId },
          isAutomatic: { eq: isAutomatic },
        },
        relations: { roles: true },
      } satisfies QueryStatement,
      {},
      handlerMeta,
    );

    if (!transition) {
      // Names are read only on this rejection path, so the happy path gains no query.
      const [fromStateName, toStateName] = await Promise.all([
        this.resolveStateName(fromStateId, handlerMeta),
        this.resolveStateName(toStateId, handlerMeta),
      ]);
      const mode = isAutomatic ? 'automatic' : 'manual';

      throw automationStateMachineBadRequest(
        isAutomatic
          ? 'stateMachineAutomaticTransitionNotFound'
          : 'stateMachineManualTransitionNotFound',
        `No ${mode} transition from "${fromStateName}" to "${toStateName}" exists for "${entityType}"`,
        { entityType, fromStateName, toStateName },
      );
    }

    if (!isAutomatic) {
      // Fail-closed: no account, or a row with no roles, matches nobody.
      const authorizedRoleIds = new Set((transition.roles ?? []).map((role) => role?.id));
      const isAuthorized = (account?.roles ?? []).some((role) => authorizedRoleIds.has(role.id));

      if (!isAuthorized) {
        throw automationStateMachineBadRequest(
          'stateMachineTransitionForbidden',
          `None of the account roles is authorized to run this transition of "${entityType}"`,
          { entityType, fromStateId, toStateId },
        );
      }
    }

    const targetState = await this.findStateService.main(
      { where: { id: { eq: toStateId } }, relations: { category: true } } satisfies QueryStatement,
      {},
      handlerMeta,
    );

    await this.createHistoryService.main(
      {
        id: uuid(),
        machineId,
        itemId,
        fromStateId,
        toStateId,
        accountId: isAutomatic ? null : (account?.id ?? null),
        isAutomatic,
      },
      handlerMeta,
    );

    return toAutomationStateMachineStateSnapshot(targetState);
  }

  private toHandlerMeta(options: RepositoryOptions): HandlerMeta {
    return { timezone: process.env.TZ, repositoryOptions: options };
  }

  /**
   * The state name for a rejection message, in the fallback language of the system (the message is
   * not tied to a request language). A state with no name in any language is shown as its code, and
   * an id that resolves to no row as the id.
   *
   * @rule BR-AUTOMATION-STATE-MACHINE-003
   * @rule BR-AUTOMATION-STATE-MACHINE-008
   */
  private async resolveStateName(stateId: string, handlerMeta: HandlerMeta): Promise<string> {
    const state = await this.findStateService.main(
      { where: { id: { eq: stateId } } } satisfies QueryStatement,
      {},
      handlerMeta,
    );

    if (!state) return stateId;

    const fallbackLang = await this.getFallbackLangService.get<{ iso6392: string }>();

    return (
      this.i18nService.resolveLabel(
        state.nameI18n,
        fallbackLang.iso6392,
        state.translatedLocales,
      ) || state.code
    );
  }

  /**
   * @rule BR-AUTOMATION-STATE-MACHINE-003
   * @rule BR-AUTOMATION-STATE-MACHINE-009
   */
  private async resolveMachineId(
    entityType: string,
    field: string,
    handlerMeta: HandlerMeta,
  ): Promise<string> {
    const machine = await this.findMachineService.main(
      {
        where: { entityType: { eq: entityType }, field: { eq: field } },
      } satisfies QueryStatement,
      {},
      handlerMeta,
    );

    if (!machine) {
      throw automationStateMachineBadRequest(
        'stateMachineNotRegistered',
        `No state machine is registered for "${entityType}" on field "${field}"`,
        { entityType, field },
      );
    }

    return machine.id;
  }
}
