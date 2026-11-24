/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import { ToolsMailboxInboundProviderEnum, ToolsMailboxOutboundProviderEnum } from '@api/graphql.js';
import { ApiProperty } from '@nestjs/swagger';

export class ToolsUpdateMailboxByIdDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier of the mailbox. UUID v4 format, generated automatically on creation. It is the reference other bounded contexts store to use the mailbox.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description:
      'Human-readable name that tells administrators what the mailbox is for (e.g. "Supplier invoices"). Shown in selectors and listings next to the address.',
  })
  name?: string;

  @ApiProperty({
    type: String,
    description:
      'E-mail address of the mailbox. Unique across the catalog: one row per address, so the status of a mailbox is never split between two rows. It is the sender address of every message sent through the mailbox and the user the inbound provider authenticates as.',
  })
  address?: string;

  @ApiProperty({
    type: String,
    description:
      'Display name shown to recipients in the From header of mails sent through this mailbox; empty means the bare address.',
  })
  senderName?: string;

  @ApiProperty({
    enum: ToolsMailboxInboundProviderEnum,
    description:
      'Provider the platform reads this mailbox through. It selects the adapter and therefore the format of inboundSecret. NULL means the mailbox is not read by the platform; setting it to NULL also clears inboundSecret and inboundStatus. Changing it requires a new inboundSecret in the same request.',
  })
  inboundProvider?: ToolsMailboxInboundProviderEnum;

  @ApiProperty({
    type: String,
    description:
      "JSON secret the platform presents to the inbound provider; its fields depend on inboundProvider (see the secret template served by get-secret-template). Validated with the adapter's own parser on save, encrypted at rest, never returned by any read, decrypted only server-side. An empty value on update leaves the stored secret untouched.",
  })
  inboundSecret?: string;

  @ApiProperty({
    enum: ToolsMailboxOutboundProviderEnum,
    description:
      'Provider the platform sends from this mailbox through. It selects the transport and therefore the format of outboundSecret. NULL means the platform does not send from this mailbox; setting it to NULL also clears outboundSecret and outboundStatus. Changing it requires a new outboundSecret in the same request.',
  })
  outboundProvider?: ToolsMailboxOutboundProviderEnum;

  @ApiProperty({
    type: String,
    description:
      "JSON secret the platform presents to the outbound provider; its fields depend on outboundProvider (see the secret template served by get-secret-template). Validated with the transport's own parser on save, encrypted at rest, never returned by any read, decrypted only server-side and never handed to another bounded context. An empty value on update leaves the stored secret untouched.",
  })
  outboundSecret?: string;
}
