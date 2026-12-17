/**
 * Boot registration of `FixtureStatefulItem` in the `automation` rules engine (add-rules-engine,
 * design.md D13; typed vocabulary in add-rules-engine-decision-tables, D11). The declaration exists
 * to exercise every rule of the capability with a vocabulary shaped like PRD F8, and carries no
 * business logic:
 *
 * - `CODE` and `CHANNEL` are `TEXT` fields that read the in-memory item; `CHANNEL` is nullable, so
 *   `EXISTS` and `NOT_EXISTS` have something to tell apart.
 * - `STATE` is an `OPTIONS` field that reads the STORED state code: it is the only field an earlier
 *   `MOVE_TO_STATE` of the same evaluation can change, so it must go through the run's options, not
 *   through the item. Its options are the states the fixture machine is seeded with.
 * - `FORWARD` (`recipients`, an `EMAIL_LIST`), `HOLD` (`days`, a `NUMBER`) and `ASSOCIATE_PARTNER`
 *   (`partnerCode`, a `REFERENCE` searched in a constant list of fake partners) have no side effect
 *   and return their parameters as output; `FAIL` always throws, to prove failure isolation.
 * - `stateMachines` opts in to the built-in `MOVE_TO_STATE`, one binding per state column; the fixture keeps owning its `stateId`.
 */
import type { FixtureStatefulItem } from '@api/graphql.js';
import {
  FixtureFindStatefulItemByIdService,
  FixtureUpdateStatefulItemByIdService,
} from '@app/fixture/stateful-item/index.js';
import { WithSystemContext } from '@aurorajs.dev/core-back';
import {
  AUTOMATION_RULES_ENGINE_REGISTRAR,
  type AutomationRulesEngineEntityDeclaration,
  type AutomationRulesEngineOption,
  type AutomationRulesEngineOptionsResolver,
  type IAutomationRulesEngineRegistrar,
} from '@bridges/automation/rules-engine/index.js';
import { Inject, Injectable, type OnApplicationBootstrap } from '@nestjs/common';
import {
  FIXTURE_STATEFUL_ITEM_ENTITY_TYPE,
  FIXTURE_STATEFUL_ITEM_STATE_FIELD,
  FIXTURE_STATEFUL_ITEM_STATE_OPTIONS,
} from './fixture-state-machine.registration.js';

type FixtureRulesEngineItem = Pick<FixtureStatefulItem, 'id' | 'code' | 'channel' | 'stateId'>;

const FIXTURE_PARTNERS: AutomationRulesEngineOption[] = [
  { code: 'P-1', label: 'Acme Corporation' },
  { code: 'P-2', label: 'Contoso Ltd' },
  { code: 'P-3', label: 'Globex' },
  { code: 'P-4', label: 'Initech' },
  { code: 'P-5', label: 'Umbrella Industries' },
];

/** Options out of a constant list: by codes when given, else by a case-insensitive text. */
const optionsFrom =
  (options: AutomationRulesEngineOption[]): AutomationRulesEngineOptionsResolver =>
  async ({ search, codes, limit }) => {
    const needle = search?.toLowerCase();

    return options
      .filter((option) => !codes || codes.includes(option.code))
      .filter(
        (option) =>
          !needle ||
          option.code.toLowerCase().includes(needle) ||
          option.label.toLowerCase().includes(needle),
      )
      .slice(0, limit)
      .map(({ code, label }) => ({ code, label }));
  };

@Injectable()
export class FixtureRulesEngineRegistration implements OnApplicationBootstrap {
  constructor(
    @Inject(AUTOMATION_RULES_ENGINE_REGISTRAR)
    private readonly registrar: IAutomationRulesEngineRegistrar,
    private readonly findByIdService: FixtureFindStatefulItemByIdService,
    private readonly updateByIdService: FixtureUpdateStatefulItemByIdService,
  ) {}

  @WithSystemContext('fixture.seeder')
  async onApplicationBootstrap(): Promise<void> {
    await this.registrar.registerEntity(this.declaration());
  }

  private declaration(): AutomationRulesEngineEntityDeclaration<FixtureRulesEngineItem> {
    return {
      entityType: FIXTURE_STATEFUL_ITEM_ENTITY_TYPE,
      label: 'Stateful items',
      fields: [
        { code: 'CODE', label: 'Code', valueType: 'TEXT', resolve: (item) => item.code },
        {
          code: 'CHANNEL',
          label: 'Channel',
          valueType: 'TEXT',
          resolve: (item) => item.channel,
        },
        {
          code: 'STATE',
          label: 'State',
          valueType: 'OPTIONS',
          options: optionsFrom(FIXTURE_STATEFUL_ITEM_STATE_OPTIONS),
          resolve: async (item, options) => {
            const stored = await this.findByIdService.main(
              item.id,
              { relations: { state: true } },
              { repositoryOptions: options },
            );

            return stored?.state?.code;
          },
        },
      ],
      actions: [
        {
          code: 'FORWARD',
          label: 'Forward',
          parameters: [
            { code: 'recipients', label: 'Recipients', type: 'EMAIL_LIST', required: true },
          ],
          execute: async ({ parameters }) => parameters,
        },
        {
          code: 'HOLD',
          label: 'Hold',
          parameters: [{ code: 'days', label: 'Days', type: 'NUMBER', required: true }],
          execute: async ({ parameters }) => parameters,
        },
        {
          code: 'ASSOCIATE_PARTNER',
          label: 'Associate partner',
          parameters: [
            {
              code: 'partnerCode',
              label: 'Partner',
              type: 'REFERENCE',
              required: true,
              options: optionsFrom(FIXTURE_PARTNERS),
            },
          ],
          execute: async ({ parameters }) => parameters,
        },
        {
          code: 'FAIL',
          label: 'Fail',
          execute: () => Promise.reject(new Error('FAIL action always fails')),
        },
      ],
      stateMachines: [
        {
          field: FIXTURE_STATEFUL_ITEM_STATE_FIELD,
          readStateId: (item) => item.stateId,
          writeStateId: async (itemId, stateId, options) => {
            await this.updateByIdService.main({ id: itemId, stateId }, undefined, {
              repositoryOptions: options,
            });
          },
        },
      ],
    };
  }
}
