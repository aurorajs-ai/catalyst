/** Shared fixture of the agent manager suites: a definition and the removal of what it wrote. */
import type { ToolsAgentDefinition } from '@bridges/tools/agent/index.js';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { createHash } from 'node:crypto';

export function agentDefinition(code: string, major = 1): ToolsAgentDefinition<unknown, unknown> {
  const outputSchema = JSON.stringify({
    type: 'object',
    additionalProperties: false,
    required: ['category', 'matches'],
    properties: {
      category: { type: 'string' },
      matches: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['code'],
          properties: { code: { type: 'string' } },
        },
      },
    },
  });

  return {
    code,
    boundedContext: 'e2e',
    major,
    input: { subject: { type: 'text' }, body: { type: 'text' } },
    outputSchema,
    comparators: {
      fields: { category: { compare: 'exact' }, 'matches[].code': { compare: 'exact' } },
      listKeys: { matches: ['code'] },
    },
    notStored: { input: [], output: [] },
    shapeHash: createHash('sha256').update(outputSchema).digest('hex'),
    content: {
      provider: 'fake',
      model: 'fake-model',
      effort: 'low',
      maxTokens: 1000,
      systemPrompt: 'You triage tickets.\n\nAnswer with JSON.\n',
      messageTemplate: 'Subject: {{subject}}\n{{body}}\n',
      descriptions: { category: 'The kind of ticket', 'matches[].code': 'A label' },
    },
  };
}

/** Removes the agents whose code matches `pattern`, with everything hanging from them. */
export async function deleteAgents(db: NodePgDatabase, pattern: string): Promise<void> {
  const majors = sql`SELECT m.id FROM tools_agent_major m JOIN tools_agent a ON a.id = m.agent_id
    WHERE a.code LIKE ${pattern}`;
  const versions = sql`SELECT id FROM tools_agent_version WHERE major_id IN (${majors})`;

  await db.execute(sql`DELETE FROM tools_agent_activation WHERE version_id IN (${versions})`);
  await db.execute(sql`DELETE FROM tools_agent_battery_run WHERE major_id IN (${majors})`);
  await db.execute(sql`DELETE FROM tools_agent_case WHERE major_id IN (${majors})`);
  await db.execute(sql`DELETE FROM tools_agent_version WHERE major_id IN (${majors})`);
  await db.execute(sql`DELETE FROM tools_agent_major WHERE id IN (${majors})`);
  await db.execute(sql`DELETE FROM tools_agent WHERE code LIKE ${pattern}`);
}
