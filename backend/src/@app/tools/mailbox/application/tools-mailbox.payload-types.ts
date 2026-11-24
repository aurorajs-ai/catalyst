/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import {
  ToolsCreateMailboxInput,
  ToolsMailboxInboundStatusEnum,
  ToolsMailboxOutboundStatusEnum,
  ToolsUpdateMailboxByIdInput,
  ToolsUpdateMailboxesInput,
} from '@api/graphql.js';

/**
 * Internal service payload types for ToolsMailbox — the public
 * write input intersected with its readonly properties as optional members.
 * Only the generated write SERVICES type their payload with these; handlers,
 * resolvers and controllers keep the narrower public input (design.md D8).
 */
export type ToolsCreateMailboxPayload = ToolsCreateMailboxInput & {
  inboundStatus?: ToolsMailboxInboundStatusEnum;
  outboundStatus?: ToolsMailboxOutboundStatusEnum;
};

export type ToolsUpdateMailboxByIdPayload = ToolsUpdateMailboxByIdInput & {
  inboundStatus?: ToolsMailboxInboundStatusEnum;
  outboundStatus?: ToolsMailboxOutboundStatusEnum;
};

export type ToolsUpdateMailboxesPayload = ToolsUpdateMailboxesInput & {
  inboundStatus?: ToolsMailboxInboundStatusEnum;
  outboundStatus?: ToolsMailboxOutboundStatusEnum;
};
