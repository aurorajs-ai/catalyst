export interface ToolsMailboxOutgoingAttachment {
  filename: string;
  content: Buffer;
  contentType?: string;
}

// No `from`: the sender address is always the mailbox's own address.
export interface ToolsMailboxOutgoingMail {
  to: string | string[];
  cc?: string | string[];
  bcc?: string | string[];
  replyTo?: string;
  subject: string;
  text?: string;
  // Required: the platform mailer compiles a template for any mail without `html` and fails.
  html: string;
  attachments?: ToolsMailboxOutgoingAttachment[];
}

/**
 * Port contract of the `tools/mailbox` outbound capability, in supplier territory. Fully wrapped:
 * the secret never leaves `tools`, which builds the provider transport itself.
 */
export interface IToolsMailboxSender {
  send(mailboxId: string, mail: ToolsMailboxOutgoingMail): Promise<void>;
}
