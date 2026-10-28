import { ToolsMailboxSenderAdapter } from '@bridges/tools/mailbox/adapters/index.js';
import { TOOLS_MAILBOX_SENDER } from '@bridges/tools/mailbox/ports/index.js';
import { Provider } from '@nestjs/common';

export const toolsMailboxSenderBridge: Provider = {
  provide: TOOLS_MAILBOX_SENDER,
  useExisting: ToolsMailboxSenderAdapter,
};
