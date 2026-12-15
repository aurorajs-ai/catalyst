/**
 * Boot registration of the `FixtureStatefulItem` state machine (add-configurable-state-machine,
 * design.md D8). The declaration exists to exercise every rule of the capability:
 *
 * - `RECEIVED` is the initial minimum state; `READY`, `SENT`, `ERROR` and `ARCHIVED` are the other
 *   minimum states, each in its own category.
 * - `PENDING_APPROVAL` is configured but no transition targets it: a reserved state that nothing
 *   can reach.
 * - `ERROR` to `READY` exists in both modes; `SENT` to `READY` does not, so a stale retry after
 *   sending is rejected.
 * - No transition ships with roles: a manual transition is fail-closed until an administrator
 *   assigns a role through the pivot.
 */
import { WithSystemContext } from '@aurorajs.dev/core-back';
import {
  AUTOMATION_STATE_MACHINE_REGISTRAR,
  type AutomationStateMachineDeclaration,
  type IAutomationStateMachineRegistrar,
} from '@bridges/automation/state-machine/index.js';
import { Inject, Injectable, type OnApplicationBootstrap } from '@nestjs/common';

export const FIXTURE_STATEFUL_ITEM_ENTITY_TYPE = 'FixtureStatefulItem';
/** Column of the item that stores the state of its machine (declared, never inferred). */
export const FIXTURE_STATEFUL_ITEM_STATE_FIELD = 'stateId';

const declaration: AutomationStateMachineDeclaration = {
  entityType: FIXTURE_STATEFUL_ITEM_ENTITY_TYPE,
  field: FIXTURE_STATEFUL_ITEM_STATE_FIELD,
  label: 'Stateful items',
  categories: [
    { code: 'ENTRY', label: 'Entry', sort: 1 },
    { code: 'READY', label: 'Ready', sort: 2 },
    { code: 'SENT', label: 'Sent', sort: 3 },
    { code: 'ERROR', label: 'Error', sort: 4 },
    { code: 'ARCHIVED', label: 'Archived', sort: 5 },
    { code: 'WAITING', label: 'Waiting', sort: 6 },
  ],
  minimumStates: [
    {
      code: 'RECEIVED',
      nameI18n: { es: 'Recibido', en: 'Received' },
      categoryCode: 'ENTRY',
      isInitial: true,
      sort: 1,
    },
    { code: 'READY', nameI18n: { es: 'Listo', en: 'Ready' }, categoryCode: 'READY', sort: 2 },
    { code: 'SENT', nameI18n: { es: 'Enviado', en: 'Sent' }, categoryCode: 'SENT', sort: 3 },
    { code: 'ERROR', nameI18n: { es: 'Error', en: 'Error' }, categoryCode: 'ERROR', sort: 4 },
    {
      code: 'ARCHIVED',
      nameI18n: { es: 'Archivado', en: 'Archived' },
      categoryCode: 'ARCHIVED',
      sort: 5,
    },
  ],
  initialConfiguration: {
    states: [
      {
        code: 'PENDING_APPROVAL',
        nameI18n: { es: 'Pendiente de aprobación', en: 'Pending approval' },
        categoryCode: 'WAITING',
        sort: 6,
      },
    ],
    transitions: [
      { fromCode: 'RECEIVED', toCode: 'READY', isAutomatic: true },
      { fromCode: 'READY', toCode: 'SENT', isAutomatic: true },
      { fromCode: 'READY', toCode: 'ERROR', isAutomatic: true },
      { fromCode: 'ERROR', toCode: 'READY', isAutomatic: true },
      { fromCode: 'ERROR', toCode: 'READY', isAutomatic: false },
      { fromCode: 'SENT', toCode: 'ARCHIVED', isAutomatic: false },
    ],
  },
};

/**
 * The states the machine is seeded with (minimum and configured), as `{ code, label }`. The rules
 * engine registration offers them as the options of the `STATE` field, labelled in English (the
 * options are static, not per language); a state an administrator adds later is not listed, which
 * is enough for a fixture.
 */
export const FIXTURE_STATEFUL_ITEM_STATE_OPTIONS = [
  ...declaration.minimumStates,
  ...(declaration.initialConfiguration?.states ?? []),
]
  .sort((a, b) => a.sort - b.sort)
  .map(({ code, nameI18n }) => ({ code, label: nameI18n.en }));

@Injectable()
export class FixtureStateMachineRegistration implements OnApplicationBootstrap {
  constructor(
    @Inject(AUTOMATION_STATE_MACHINE_REGISTRAR)
    private readonly registrar: IAutomationStateMachineRegistrar,
  ) {}

  @WithSystemContext('fixture.seeder')
  async onApplicationBootstrap(): Promise<void> {
    await this.registrar.register(declaration);
  }
}
