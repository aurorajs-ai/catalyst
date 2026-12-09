/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import { ToolsMailboxDirectionEnum, ToolsMailboxSecretTemplate } from '@api/graphql.js';
import {
  MAILBOX_OUTBOUND_PROVIDER,
  MAILBOX_PROVIDER,
  MailboxCatalogProviders,
  type MailboxOutboundProvider,
  type MailboxProvider,
} from '@aurora/modules/mailbox/index.js';
import { BadRequestException, Injectable } from '@nestjs/common';

@Injectable()
export class ToolsGetSecretTemplateMailboxHandler {
  // #region customizations
  constructor(private readonly mailboxProviders: MailboxCatalogProviders) {}
  // #endregion

  // No @ApplySchema on purpose: the arguments are two primitives, not an aggregate payload.
  async main(
    direction: ToolsMailboxDirectionEnum,
    provider: string,
  ): Promise<ToolsMailboxSecretTemplate> {
    // #region customizations
    if (direction === ToolsMailboxDirectionEnum.INBOUND) {
      if (!(Object.values(MAILBOX_PROVIDER) as string[]).includes(provider)) {
        throw this.providerOutsideDirection(direction, provider);
      }
      return {
        template: this.mailboxProviders.inboundDescriptor(provider as MailboxProvider).template,
      };
    }

    if (!(Object.values(MAILBOX_OUTBOUND_PROVIDER) as string[]).includes(provider)) {
      throw this.providerOutsideDirection(direction, provider);
    }
    return {
      template: this.mailboxProviders.outboundDescriptor(provider as MailboxOutboundProvider)
        .template,
    };
    // #endregion
  }

  // #region customizations
  private providerOutsideDirection(
    direction: ToolsMailboxDirectionEnum,
    provider: string,
  ): BadRequestException {
    return new BadRequestException({
      statusCode: 400,
      message: `Provider ${provider} is not a ${direction} provider`,
      translation: 'tools.error.mailboxProviderNotInDirection',
      placeholders: { direction, provider },
    });
  }
  // #endregion
}
