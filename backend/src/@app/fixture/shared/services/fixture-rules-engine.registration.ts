/**
 * Boot registration of `FixtureStatefulItem` in the `automation` rules engine (add-rules-engine,
 * design.md D13). The declaration exists to exercise every rule of the capability:
 *
 * - `CODE` and `CHANNEL` read the in-memory item; `CHANNEL` is nullable, so `EXISTS` and
 *   `NOT_EXISTS` have something to tell apart.
 * - `STATE` reads the STORED state code: it is the only field an earlier `MOVE_TO_STATE` of the same
 *   evaluation can change, so it must go through the run's options, not through the item.
 * - `RECORD_DESTINATIONS` resolves destinations by a fixed code or by a field and returns the
 *   emails; `FAIL` always throws, to prove failure isolation.
 * - `stateMachine` opts in to the built-in `MOVE_TO_STATE`; the fixture keeps owning its `stateId`.
 */
import type { FixtureStatefulItem } from '@api/graphql.js';
import {
  FixtureFindStatefulItemByIdService,
  FixtureUpdateStatefulItemByIdService,
} from '@app/fixture/stateful-item/index.js';
import {
  AUTOMATION_RULES_ENGINE_REGISTRAR,
  type AutomationRulesEngineActionContext,
  type AutomationRulesEngineDestinationSnapshot,
  type AutomationRulesEngineEntityDeclaration,
  type IAutomationRulesEngineRegistrar,
} from '@bridges/automation/rules-engine/index.js';
import { Inject, Injectable, type OnApplicationBootstrap } from '@nestjs/common';
import { FIXTURE_STATEFUL_ITEM_ENTITY_TYPE } from './fixture-state-machine.registration.js';

type FixtureRulesEngineItem = Pick<FixtureStatefulItem, 'id' | 'code' | 'channel' | 'stateId'>;

@Injectable()
export class FixtureRulesEngineRegistration implements OnApplicationBootstrap {
  constructor(
    @Inject(AUTOMATION_RULES_ENGINE_REGISTRAR)
    private readonly registrar: IAutomationRulesEngineRegistrar,
    private readonly findByIdService: FixtureFindStatefulItemByIdService,
    private readonly updateByIdService: FixtureUpdateStatefulItemByIdService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.registrar.registerEntity(this.declaration());
  }

  private declaration(): AutomationRulesEngineEntityDeclaration<FixtureRulesEngineItem> {
    return {
      entityType: FIXTURE_STATEFUL_ITEM_ENTITY_TYPE,
      label: 'Stateful items',
      fields: [
        { code: 'CODE', label: 'Code', resolve: (item) => item.code },
        { code: 'CHANNEL', label: 'Channel', resolve: (item) => item.channel },
        {
          code: 'STATE',
          label: 'State',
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
          code: 'RECORD_DESTINATIONS',
          label: 'Record destinations',
          execute: (context) => this.recordDestinations(context),
        },
        {
          code: 'FAIL',
          label: 'Fail',
          execute: () => Promise.reject(new Error('FAIL action always fails')),
        },
      ],
      stateMachine: {
        readStateId: (item) => item.stateId,
        writeStateId: async (itemId, stateId, options) => {
          await this.updateByIdService.main({ id: itemId, stateId }, undefined, {
            repositoryOptions: options,
          });
        },
      },
    };
  }

  private async recordDestinations(
    context: AutomationRulesEngineActionContext<FixtureRulesEngineItem>,
  ): Promise<{ emails: string[] }> {
    const { destinationCode, destinationField } = context.parameters;
    let destination: AutomationRulesEngineDestinationSnapshot | null;

    if (typeof destinationCode === 'string') {
      destination = await context.destinations.findByCode(destinationCode);
    } else if (typeof destinationField === 'string') {
      destination = await context.destinations.findByField(destinationField);
    } else {
      throw new Error(
        'RECORD_DESTINATIONS requires the parameter "destinationCode" or "destinationField"',
      );
    }

    if (!destination) {
      throw new Error(
        `RECORD_DESTINATIONS found no destination for ${
          typeof destinationCode === 'string'
            ? `code "${destinationCode}"`
            : `field "${destinationField as string}"`
        }`,
      );
    }

    return { emails: destination.mailboxes.map((mailbox) => mailbox.email) };
  }
}
