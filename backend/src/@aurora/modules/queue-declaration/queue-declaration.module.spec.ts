import { Test } from '@nestjs/testing';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { QueueDeclarationContribution } from './queue-declaration-contribution.js';
import { QueueDeclarationModule } from './queue-declaration.module.js';
import type { QueueDeclaration } from './queue-declaration.types.js';

const queues: QueueDeclaration[] = [
  {
    name: 'queue-a',
    concurrency: 1,
    retention: { completed: { count: 10, age: 60 }, failed: { count: 20, age: 120 } },
  },
  {
    name: 'queue-b',
    concurrency: 2,
    retention: { completed: { count: 30 }, failed: { age: 240 } },
  },
];

describe('QueueDeclarationModule.forFeature', () => {
  it('provides exactly one QueueDeclarationContribution by value holding the given queues', () => {
    const dynamicModule = QueueDeclarationModule.forFeature(queues);

    expect(dynamicModule.module).toBe(QueueDeclarationModule);
    expect(dynamicModule.providers).toHaveLength(1);
    const [provider] = dynamicModule.providers as {
      provide: unknown;
      useValue: QueueDeclarationContribution;
    }[];
    expect(provider.provide).toBe(QueueDeclarationContribution);
    expect(provider.useValue).toBeInstanceOf(QueueDeclarationContribution);
    expect(provider.useValue.queues).toEqual(queues);
  });

  it('is not global and exports nothing, so discovery is the only way to read it', () => {
    const dynamicModule = QueueDeclarationModule.forFeature(queues);

    expect(dynamicModule.global).toBeFalsy();
    expect(dynamicModule.exports).toBeUndefined();
  });

  it('stays inert when nothing collects it: compiles and closes without error', async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [QueueDeclarationModule.forFeature(queues)],
    }).compile();

    expect(moduleRef.get(QueueDeclarationContribution).queues).toEqual(queues);
    await expect(moduleRef.close()).resolves.toBeUndefined();
  });
});

describe('queue-declaration module files', () => {
  const dir = dirname(fileURLToPath(import.meta.url));
  const sources = readdirSync(dir)
    .filter((file) => file.endsWith('.ts') && !file.endsWith('.spec.ts'))
    .map((file) => ({ file, content: readFileSync(join(dir, file), 'utf8') }));
  const FORBIDDEN =
    /from\s+['"](bullmq|@nestjs\/bullmq|ioredis|@app\/|@api\/|@bridges\/|@config\/)/;

  it('has implementation files to inspect', () => {
    expect(sources.length).toBeGreaterThanOrEqual(4);
  });

  it.each(sources.map(({ file, content }) => [file, content] as const))(
    '%s imports neither BullMQ, Redis nor application code (HR-PORTS-001)',
    (_file, content) => {
      expect(content).not.toMatch(FORBIDDEN);
    },
  );
});
