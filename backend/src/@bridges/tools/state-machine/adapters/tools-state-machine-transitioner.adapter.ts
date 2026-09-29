/**
 * Supplier-side adapter for the `IToolsStateMachineTransitioner` port (add-configurable-state-machine,
 * design.md D6). Zero-leak variant: registered in `ToolsModule.providers`.
 *
 * Every read and write travels with the consumer's `options` (its transaction), so the history row
 * and the consumer's own `stateId` change commit or roll back together. A rejection is a translated
 * `BadRequestException` raised BEFORE the history write, so it leaves nothing behind.
 */
import { toolsStateMachineBadRequest } from '@app/tools/shared/index.js';
import { ToolsCreateStateMachineHistoryService } from '@app/tools/state-machine-history/index.js';
import { ToolsFindStateMachineMachineService } from '@app/tools/state-machine-machine/index.js';
import { ToolsFindStateMachineStateService } from '@app/tools/state-machine-state/index.js';
import { ToolsFindStateMachineTransitionService } from '@app/tools/state-machine-transition/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { HandlerMeta, QueryStatement, RepositoryOptions, uuid } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import type {
  IToolsStateMachineTransitioner,
  ToolsStateMachineStateSnapshot,
} from '../ports/index.js';
import { toToolsStateMachineStateSnapshot } from './tools-state-machine-state-snapshot.mapper.js';

@Injectable()
export class ToolsStateMachineTransitionerAdapter implements IToolsStateMachineTransitioner {
  constructor(
    private readonly findMachineService: ToolsFindStateMachineMachineService,
    private readonly findStateService: ToolsFindStateMachineStateService,
    private readonly findTransitionService: ToolsFindStateMachineTransitionService,
    private readonly createHistoryService: ToolsCreateStateMachineHistoryService,
  ) {}

  async enter(
    entityType: string,
    itemId: string,
    account: AuthenticatedAccount | null,
    options: RepositoryOptions,
  ): Promise<ToolsStateMachineStateSnapshot> {
    const handlerMeta = this.toHandlerMeta(options);
    const machineId = await this.resolveMachineId(entityType, handlerMeta);

    const initialState = await this.findStateService.main(
      {
        where: { machineId: { eq: machineId }, isInitial: { eq: true } },
        relations: { category: true },
      } satisfies QueryStatement,
      {},
      handlerMeta,
    );

    if (!initialState) {
      throw toolsStateMachineBadRequest(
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

    return toToolsStateMachineStateSnapshot(initialState);
  }

  async transition(
    entityType: string,
    itemId: string,
    fromStateId: string,
    toStateId: string,
    isAutomatic: boolean,
    account: AuthenticatedAccount | null,
    options: RepositoryOptions,
  ): Promise<ToolsStateMachineStateSnapshot> {
    const handlerMeta = this.toHandlerMeta(options);
    const machineId = await this.resolveMachineId(entityType, handlerMeta);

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

      throw toolsStateMachineBadRequest(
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
        throw toolsStateMachineBadRequest(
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

    return toToolsStateMachineStateSnapshot(targetState);
  }

  private toHandlerMeta(options: RepositoryOptions): HandlerMeta {
    return { timezone: process.env.TZ, repositoryOptions: options };
  }

  /** The state name for a rejection message; an id that resolves to no row is shown as the id. */
  private async resolveStateName(stateId: string, handlerMeta: HandlerMeta): Promise<string> {
    const state = await this.findStateService.main(
      { where: { id: { eq: stateId } } } satisfies QueryStatement,
      {},
      handlerMeta,
    );

    return state?.name ?? stateId;
  }

  private async resolveMachineId(entityType: string, handlerMeta: HandlerMeta): Promise<string> {
    const machine = await this.findMachineService.main(
      { where: { entityType: { eq: entityType } } } satisfies QueryStatement,
      {},
      handlerMeta,
    );

    if (!machine) {
      throw toolsStateMachineBadRequest(
        'stateMachineNotRegistered',
        `No state machine is registered for "${entityType}"`,
        { entityType },
      );
    }

    return machine.id;
  }
}
