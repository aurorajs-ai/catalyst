import type { QueueDeclaration } from '@aurora/modules/queue-declaration/index.js';
import { QueueDeclarationContribution } from '@aurora/modules/queue-declaration/index.js';
import { queueManagerCollectQueueDeclarations } from './queue-manager-collect-queue-declarations.function.js';

const declaration = (name: string): QueueDeclaration => ({
  name,
  concurrency: 1,
  retention: { completed: { count: 1 }, failed: { count: 2 } },
});

describe('queueManagerCollectQueueDeclarations', () => {
  it('flattens the queues of every contribution, in order', () => {
    const result = queueManagerCollectQueueDeclarations([
      new QueueDeclarationContribution([declaration('a'), declaration('b')]),
      new QueueDeclarationContribution([declaration('c')]),
    ]);

    expect(result.map((queue) => queue.name)).toEqual(['a', 'b', 'c']);
  });

  it('ignores instances that are not contributions, and undefined', () => {
    const result = queueManagerCollectQueueDeclarations([
      undefined,
      { queues: [declaration('looks-like-one')] },
      'text',
      new QueueDeclarationContribution([declaration('a')]),
    ]);

    expect(result.map((queue) => queue.name)).toEqual(['a']);
  });

  it('returns an empty list when nothing contributes', () => {
    expect(queueManagerCollectQueueDeclarations([])).toEqual([]);
    expect(queueManagerCollectQueueDeclarations([undefined])).toEqual([]);
  });

  it('throws naming the queue when a name repeats within one contribution', () => {
    expect(() =>
      queueManagerCollectQueueDeclarations([
        new QueueDeclarationContribution([declaration('dup'), declaration('dup')]),
      ]),
    ).toThrow(/"dup"/);
  });

  it('throws naming the queue when a name repeats across two contributions', () => {
    expect(() =>
      queueManagerCollectQueueDeclarations([
        new QueueDeclarationContribution([declaration('dup')]),
        new QueueDeclarationContribution([declaration('other'), declaration('dup')]),
      ]),
    ).toThrow(/"dup".*unique/);
  });
});
