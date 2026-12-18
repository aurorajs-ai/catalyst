export interface ToolsMailboxOutgoingAttachment {
  filename: string;
  content: Buffer;
  contentType?: string;
}

// No `from`: the sender address is always the mailbox's own address.
interface ToolsMailboxOutgoingEnvelope {
  to: string | string[];
  cc?: string | string[];
  bcc?: string | string[];
  replyTo?: string;
  subject: string;
  attachments?: ToolsMailboxOutgoingAttachment[];
}

// A mail carries an HTML body, a text body or both; one of the two is required by the type.
type ToolsMailboxOutgoingBody = { html: string; text?: string } | { text: string; html?: string };

export type ToolsMailboxOutgoingMail = ToolsMailboxOutgoingEnvelope & ToolsMailboxOutgoingBody;

/**
 * Port contract of the `tools/mailbox` outbound capability, in supplier territory. Fully wrapped:
 * the secret never leaves `tools`, which builds the provider transport itself.
 */
export interface IToolsMailboxSender {
  send(mailboxId: string, mail: ToolsMailboxOutgoingMail): Promise<void>;
}
