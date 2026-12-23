/**
 * E2E — the boot loader of the agent manager (change `add-agent-manager`, tasks 4.1 and 4.2).
 *
 * Boots the real `AppModule` with a module that declares an agent in `onModuleInit`, as a consumer
 * does, and then runs further loaders with their own registry over the same database.
 */
import { ToolsDrizzleAgentActivationRepository } from '@app/tools/agent-activation/index.js';
import { ToolsDrizzleAgentMajorRepository } from '@app/tools/agent-major/index.js';
import { ToolsDrizzleAgentVersionRepository } from '@app/tools/agent-version/index.js';
import { ToolsDrizzleAgentRepository } from '@app/tools/agent/index.js';
import {
  ToolsAgentRegistryService,
  ToolsAgentStateService,
  ToolsLoadAgentsService,
} from '@app/tools/agent/shared/services/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import {
  TOOLS_AGENT_REGISTRAR,
  type IToolsAgentRegistrar,
  type ToolsAgentDefinition,
} from '@bridges/tools/agent/index.js';
import { INestApplication, Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { randomUUID } from 'node:crypto';
import { AppModule } from '../../../src/app.module.js';
import { agentDefinition, deleteAgents } from './agent.fixture.js';

const RUN_KEY = randomUUID().slice(0, 8);
const BOOT_CODE = `e2e-boot-${RUN_KEY}`;

@Injectable()
class DeclaringConsumer implements OnModuleInit {
  constructor(@Inject(TOOLS_AGENT_REGISTRAR) private readonly registrar: IToolsAgentRegistrar) {}

  onModuleInit(): void {
    this.registrar.register(agentDefinition(BOOT_CODE));
  }
}

describe('tools agent loader (e2e)', () => {
  let app: INestApplication;
  let db: NodePgDatabase;
  let loaderFor: (...definitions: ToolsAgentDefinition<unknown, unknown>[]) => {
    load: () => Promise<void>;
  };

  const versionsOf = async (code: string) =>
    (
      await db.execute<Record<string, any>>(sql`
        SELECT a.code, m.number, m.output_schema, m.comparators, m.not_stored, m.shape_hash,
               v.id AS version_id, v.minor, v.status, v.system_prompt, v.descriptions
        FROM tools_agent a
        JOIN tools_agent_major m ON m.agent_id = a.id
        JOIN tools_agent_version v ON v.major_id = m.id
        WHERE a.code = ${code}
        ORDER BY m.number, v.minor
      `)
    ).rows;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
      providers: [DeclaringConsumer],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();

    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });
    const get = <T>(type: new (...args: any[]) => T): T => moduleRef.get(type, { strict: false });
    loaderFor = (...definitions) => {
      const registry = new ToolsAgentRegistryService();
      for (const definition of definitions) registry.register(definition);
      const loader = new ToolsLoadAgentsService(
        db as any,
        registry,
        get(ToolsDrizzleAgentRepository),
        get(ToolsDrizzleAgentMajorRepository),
        get(ToolsDrizzleAgentVersionRepository),
        get(ToolsDrizzleAgentActivationRepository),
        get(ToolsAgentStateService),
      );
      return { load: () => loader.onApplicationBootstrap() };
    };
  }, 60_000);

  afterAll(async () => {
    if (db) await deleteAgents(db, `%-${RUN_KEY}`);
    await app?.close();
  });

  it('registers a new major with its active version .0 and a system activation', async () => {
    const definition = agentDefinition(BOOT_CODE);
    const rows = await versionsOf(BOOT_CODE);

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      number: 1,
      minor: 0,
      status: 'ACTIVE',
      system_prompt: definition.content.systemPrompt,
      shape_hash: definition.shapeHash,
      descriptions: definition.content.descriptions,
    });
    // The text is kept as written: its key order is the order of the answer.
    expect(rows[0].output_schema).toBe(definition.outputSchema);

    const activations = await db.execute<Record<string, any>>(sql`
      SELECT account_id, previous_version_id, battery_run_id, reason
      FROM tools_agent_activation WHERE version_id = ${rows[0].version_id}
    `);
    expect(activations.rows).toEqual([
      { account_id: null, previous_version_id: null, battery_run_id: null, reason: null },
    ]);
  });

  it('refreshes the schema, comparators and marks of the same shape and never the content', async () => {
    const code = `e2e-same-${RUN_KEY}`;
    await loaderFor(agentDefinition(code)).load();
    await db.execute(sql`
      UPDATE tools_agent_version SET system_prompt = 'edited in Aurora'
      WHERE major_id IN (SELECT m.id FROM tools_agent_major m JOIN tools_agent a ON a.id = m.agent_id WHERE a.code = ${code})
    `);

    const changed = agentDefinition(code);
    changed.comparators = { fields: { category: { compare: 'none' } }, listKeys: {} };
    changed.notStored = { input: ['subject'], output: ['category'] };
    // Another way to write the same shape.
    changed.outputSchema = JSON.stringify({
      ...JSON.parse(changed.outputSchema),
      title: 'rewritten',
    });
    changed.content.systemPrompt = 'changed in the file';
    await loaderFor(changed).load();

    const rows = await versionsOf(code);
    expect(rows).toHaveLength(1);
    expect(rows[0].system_prompt).toBe('edited in Aurora');
    expect(rows[0].output_schema).toBe(changed.outputSchema);
    expect(rows[0].comparators).toEqual(changed.comparators);
    expect(rows[0].not_stored).toEqual(changed.notStored);
  });

  it('fails on a changed shape, names the next major, and writes nothing', async () => {
    const code = `e2e-shape-${RUN_KEY}`;
    const other = `e2e-shape-other-${RUN_KEY}`;
    await loaderFor(agentDefinition(code)).load();

    const changed = { ...agentDefinition(code), shapeHash: 'f'.repeat(64) };
    await expect(loaderFor(agentDefinition(other), changed).load()).rejects.toThrow(
      new RegExp(`e2e/${code}.*major version 1.*major version 2`),
    );
    expect(await versionsOf(other)).toEqual([]);

    await loaderFor({ ...changed, major: 2 }).load();
    expect((await versionsOf(code)).map((row) => [row.number, row.minor, row.status])).toEqual([
      [1, 0, 'ACTIVE'],
      [2, 0, 'ACTIVE'],
    ]);
  });

  it('lets two instances load a new agent at the same time', async () => {
    const codes = Array.from({ length: 5 }, (_, i) => `e2e-race-${i}-${RUN_KEY}`);
    const definitions = () => codes.map((code) => agentDefinition(code));

    await Promise.all([loaderFor(...definitions()).load(), loaderFor(...definitions()).load()]);

    for (const code of codes) expect(await versionsOf(code)).toHaveLength(1);
  });
});
