/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for ToolsMailbox, derived from blueprint/tools/mailbox.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const ToolsMailboxFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'rowId',
    type: 'bigint',
    nullable: false,
    readOnly: true,
  },
  {
    name: 'name',
    type: 'varchar',
    nullable: false,
    maxLength: 128,
    rules: { minLength: 1 },
  },
  {
    name: 'address',
    type: 'varchar',
    nullable: false,
    maxLength: 128,
    rules: { minLength: 1 },
  },
  {
    name: 'senderName',
    type: 'varchar',
    nullable: true,
    maxLength: 128,
  },
  {
    name: 'inboundProvider',
    type: 'enum',
    nullable: true,
    enumOptions: ['GOOGLE', 'IMAP', 'MICROSOFT_365'],
  },
  {
    name: 'inboundSecret',
    type: 'encrypted',
    nullable: true,
    maxLength: 4096,
  },
  {
    name: 'inboundStatus',
    type: 'enum',
    nullable: true,
    enumOptions: ['CONFIGURED', 'CONNECTION_ERROR', 'VERIFIED'],
    readOnly: true,
  },
  {
    name: 'outboundProvider',
    type: 'enum',
    nullable: true,
    enumOptions: ['GOOGLE', 'MICROSOFT_365', 'SMTP'],
  },
  {
    name: 'outboundSecret',
    type: 'encrypted',
    nullable: true,
    maxLength: 4096,
  },
  {
    name: 'outboundStatus',
    type: 'enum',
    nullable: true,
    enumOptions: ['CONFIGURED', 'CONNECTION_ERROR', 'VERIFIED'],
    readOnly: true,
  },
  {
    name: 'createdAt',
    type: 'dateTime',
    nullable: true,
  },
  {
    name: 'updatedAt',
    type: 'dateTime',
    nullable: true,
  },
  {
    name: 'deletedAt',
    type: 'dateTime',
    nullable: true,
  },
];
