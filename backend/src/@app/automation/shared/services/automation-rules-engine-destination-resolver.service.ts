// Leaf import, not the module barrel: handlers of this BC import the `shared` barrel that exports
// this service, so a barrel back into a generated module closes a cycle the moment one of that
// module's handlers imports `shared`, and Nest's injection then breaks at boot.
import { AutomationFindRulesEngineDestinationCodeService } from '@app/automation/rules-engine-destination-code/application/find/automation-find-rules-engine-destination-code.service.js';
import type { RepositoryOptions } from '@aurorajs.dev/core-back';
import type { AutomationRulesEngineDestinationSnapshot } from '@bridges/automation/rules-engine/index.js';
import { Injectable } from '@nestjs/common';
import {
  automationRulesEngineExists,
  automationRulesEngineFactText,
} from '../functions/automation-rules-engine-operators.function.js';

/**
 * Resolves a destination code to its mailboxes for the actions of the rules engine (design D10).
 * Exposed to actions only through the action context, never as a port of its own.
 */
@Injectable()
export class AutomationRulesEngineDestinationResolverService {
  constructor(
    private readonly findDestinationCodeService: AutomationFindRulesEngineDestinationCodeService,
  ) {}

  /** The code and its distinct mailboxes ordered by `rowId`, or `null` when the code does not exist. */
  async findByCode(
    code: string,
    options: RepositoryOptions,
  ): Promise<AutomationRulesEngineDestinationSnapshot | null> {
    const destinationCode = await this.findDestinationCodeService.main(
      { where: { code: { eq: code } }, relations: { mailboxes: true } },
      undefined,
      { timezone: process.env.TZ, repositoryOptions: options },
    );

    if (!destinationCode) {
      return null;
    }

    const mailboxById = new Map<
      string,
      { id: string; rowId: number; name: string; email: string }
    >();

    for (const mailbox of destinationCode.mailboxes ?? []) {
      if (mailbox) {
        mailboxById.set(mailbox.id, mailbox);
      }
    }

    return {
      code: destinationCode.code,
      name: destinationCode.name,
      mailboxes: [...mailboxById.values()]
        .sort((a, b) => a.rowId - b.rowId)
        .map(({ id, name, email }) => ({ id, name, email })),
    };
  }

  /**
   * Reads the field through the run's memo and resolves the text form of its value as the code; a
   * fact that does not exist (or is not a string, number or boolean) resolves to `null`.
   */
  async findByField(
    fieldCode: string,
    facts: { get(fieldCode: string): Promise<unknown> },
    options: RepositoryOptions,
  ): Promise<AutomationRulesEngineDestinationSnapshot | null> {
    const fact = await facts.get(fieldCode);
    const code = automationRulesEngineExists(fact) ? automationRulesEngineFactText(fact) : null;

    return code === null ? null : this.findByCode(code, options);
  }
}
