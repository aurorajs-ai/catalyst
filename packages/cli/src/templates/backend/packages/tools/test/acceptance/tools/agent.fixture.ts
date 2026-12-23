/** Shared fixture of the agent manager suites: definitions, a fake provider and the booted app. */
import {
  TOOLS_AGENT_PROVIDERS,
  type ToolsAgentProvider,
  type ToolsAgentProviderAnswer,
  type ToolsAgentProviderCheck,
  type ToolsAgentProviderCheckInput,
  type ToolsAgentProviderDeferredResult,
  type ToolsAgentProviderRequest,
  type ToolsAgentProviderStreamEvent,
} from '@app/tools/agent/domain/index.js';
import { JWT_SIGNER, type IJwtSigner } from '@aurora/modules/authentication/domain/ports/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import type { ToolsAgentDefinition } from '@bridges/tools/agent/index.js';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { createHash, generateKeyPairSync, randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { App } from 'supertest/types.js';
import { BOOTSTRAP_OAUTH_CLIENT_ID } from '../../../src/@api/o-auth/o-auth-bootstrap.seeder.js';
import { AppModule } from '../../../src/app.module.js';
import {
  createAccessTokenFixture,
  deleteAccessTokenFixtures,
} from '../authentication/authentication-access-token.fixture.js';

export const FAKE_ANSWER = '{"category":"BUG","matches":[]}';
export const FAKE_USAGE = { inputTokens: 100, outputTokens: 20 };

/** Answers what the test sets, so no call leaves the machine. */
export class FakeAgentProvider implements ToolsAgentProvider {
  readonly name: string = 'fake';
  readonly capabilities = {
    documents: true,
    streaming: true,
    deferred: true,
    effortLevels: ['low', 'high'],
  };
  calls: ToolsAgentProviderRequest[] = [];
  checked: ToolsAgentProviderCheckInput[] = [];
  checkResult: (version: ToolsAgentProviderCheckInput) => Promise<ToolsAgentProviderCheck>;
  answer!: ToolsAgentProviderAnswer;
  failure: Error | null = null;
  /** Runs while the provider is answering. */
  during: (() => Promise<void>) | null = null;
  deferred!: ToolsAgentProviderDeferredResult;

  constructor() {
    this.checkResult = async () => ({ ok: true });
    this.reset();
  }

  reset(): void {
    this.calls = [];
    this.checked = [];
    this.checkResult = async () => ({ ok: true });
    this.answer = { text: FAKE_ANSWER, model: 'fake-answered', usage: FAKE_USAGE };
    this.failure = null;
    this.during = null;
    this.deferred = { status: 'PENDING' };
  }

  isConfigured(): boolean {
    return true;
  }

  check(version: ToolsAgentProviderCheckInput): Promise<ToolsAgentProviderCheck> {
    this.checked.push(version);
    return this.checkResult(version);
  }

  async generate(request: ToolsAgentProviderRequest): Promise<ToolsAgentProviderAnswer> {
    await this.called(request);
    return this.answer;
  }

  async *stream(request: ToolsAgentProviderRequest): AsyncGenerator<ToolsAgentProviderStreamEvent> {
    await this.called(request);
    yield { type: 'text-delta', text: this.answer.text };
    yield { type: 'answer', answer: this.answer };
  }

  async submit(request: ToolsAgentProviderRequest) {
    await this.called(request);
    return { reference: `batch-${randomUUID()}` };
  }

  async collect(): Promise<ToolsAgentProviderDeferredResult> {
    if (this.failure) throw this.failure;
    return this.deferred;
  }

  private async called(request: ToolsAgentProviderRequest): Promise<void> {
    this.calls.push(request);
    await this.during?.();
    if (this.failure) throw this.failure;
  }
}

/** The real `AppModule` listening, with the fake provider and one token per account. */
export async function bootAgentApp(
  providers: ToolsAgentProvider[],
  accounts: Record<string, string[]>,
  overrides: { token: symbol; value: unknown }[] = [],
) {
  process.env.OAUTH_STRATEGY = 'local-provider';
  const keys = mkdtempSync(join(tmpdir(), 'aurora-e2e-agent-keys-'));
  const { privateKey, publicKey } = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    privateKeyEncoding: { type: 'pkcs1', format: 'pem' },
    publicKeyEncoding: { type: 'spki', format: 'pem' },
  });
  process.env.OAUTH_PRIVATE_KEY_PATH = join(keys, 'oauth-private.key');
  process.env.OAUTH_PUBLIC_KEY_PATH = join(keys, 'oauth-public.key');
  writeFileSync(process.env.OAUTH_PRIVATE_KEY_PATH, privateKey);
  writeFileSync(process.env.OAUTH_PUBLIC_KEY_PATH, publicKey);

  const builder = Test.createTestingModule({ imports: [AppModule] });
  for (const { token, value } of [
    { token: TOOLS_AGENT_PROVIDERS, value: providers },
    ...overrides,
  ]) {
    builder.overrideProvider(token).useValue(value);
  }
  const moduleRef = await builder.compile();
  const app: INestApplication<App> = moduleRef.createNestApplication();
  await app.listen(0, '127.0.0.1');
  const db: NodePgDatabase = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });

  const tokens = new Map<string, string>();
  const jwtSigner = app.get<IJwtSigner>(JWT_SIGNER, { strict: false });
  for (const [id, permissions] of Object.entries(accounts)) {
    await db.execute(sql`
      INSERT INTO iam_account (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
      VALUES (
        ${id}, 'USER', ${`e2e-agent-${id}@test.local`}, ${`e2e-agent-${id}`},
        true, ${BOOTSTRAP_OAUTH_CLIENT_ID}, ARRAY[]::varchar[], ${JSON.stringify({ all: permissions })}::jsonb,
        ARRAY[]::uuid[], NOW()
      )
    `);
    tokens.set(id, (await createAccessTokenFixture(db, jwtSigner, { accountId: id })).token);
  }

  const close = async () => {
    await deleteAccessTokenFixtures(db);
    for (const id of Object.keys(accounts)) {
      await db.execute(sql`DELETE FROM iam_account WHERE id = ${id}`);
    }
    await app.close();
    rmSync(keys, { recursive: true, force: true });
  };

  return { app, db, tokens, close };
}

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

  await db.execute(sql`DELETE FROM tools_agent_run WHERE version_id IN (${versions})`);

  await db.execute(sql`DELETE FROM tools_agent_activation WHERE version_id IN (${versions})`);
  await db.execute(sql`DELETE FROM tools_agent_battery_run WHERE major_id IN (${majors})`);
  await db.execute(sql`DELETE FROM tools_agent_case WHERE major_id IN (${majors})`);
  await db.execute(sql`DELETE FROM tools_agent_version WHERE major_id IN (${majors})`);
  await db.execute(sql`DELETE FROM tools_agent_major WHERE id IN (${majors})`);
  await db.execute(sql`DELETE FROM tools_agent WHERE code LIKE ${pattern}`);
}
