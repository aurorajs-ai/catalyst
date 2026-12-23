/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-conversation.module.yaml
 */
import {
  bigint,
  boolean,
  index,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const toolsAssistantConversationTable = pgTable(
  'tools_assistant_conversation',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    accountId: uuid('account_id').notNull(),
    accountUsername: varchar('account_username', { length: 128 }),
    conversationId: uuid('conversation_id').notNull(),
    lang: varchar('lang', { length: 10 }).notNull(),
    question: text('question').notNull(),
    answer: text('answer').notNull(),
    coverage: varchar('coverage').notNull(),
    sentSectionIds: varchar('sent_section_ids', { length: 255 }).array().notNull().default([]),
    citedSectionIds: varchar('cited_section_ids', { length: 255 }).array().notNull().default([]),
    inputTokens: bigint('input_tokens', { mode: 'number' }).notNull().default(0),
    outputTokens: bigint('output_tokens', { mode: 'number' }).notNull().default(0),
    model: varchar('model', { length: 255 }),
    agentVersion: varchar('agent_version', { length: 16 }),
    modelHosting: varchar('model_hosting'),
    estimatedCost: numeric('estimated_cost', { precision: 15, scale: 8 }),
    offeredActionIds: varchar('offered_action_ids', { length: 255 }).array().notNull().default([]),
    openedActionId: varchar('opened_action_id', { length: 255 }),
    isTourCompleted: boolean('is_tour_completed').notNull().default(false),
    feedback: varchar('feedback'),
    feedbackReason: varchar('feedback_reason'),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('tools_assistant_conversation_row_id').on(table.rowId),
    index('tools_assistant_conversation_account_id').on(table.accountId),
    index('tools_assistant_conversation_conversation_id').on(table.conversationId),
  ],
);
