import { ToolsMailboxInboundAdapter } from '@bridges/tools/mailbox/adapters/index.js';
import { TOOLS_MAILBOX_INBOUND } from '@bridges/tools/mailbox/ports/index.js';
import { Provider } from '@nestjs/common';

export const toolsMailboxInboundBridge: Provider = {
  provide: TOOLS_MAILBOX_INBOUND,
  useExisting: ToolsMailboxInboundAdapter,
};
