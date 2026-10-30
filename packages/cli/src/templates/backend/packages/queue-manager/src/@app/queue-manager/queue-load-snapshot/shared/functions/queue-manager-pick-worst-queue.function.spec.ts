import { queueManagerPickWorstQueue } from './queue-manager-pick-worst-queue.function.js';

const queue = (queueName: string, occupancy: number | null, pending = 0) => ({
  queueName,
  occupancy,
  pending,
});

describe('queueManagerPickWorstQueue', () => {
  it('picks the highest occupancy and names it', () => {
    const worst = queueManagerPickWorstQueue([queue('a', 0.2), queue('b', 0.85), queue('c', 0.4)]);

    expect(worst?.queueName).toBe('b');
  });

  it('is the maximum, never the average (nine idle queues and one at 90 %)', () => {
    const queues = [...Array.from({ length: 9 }, (_, i) => queue(`q${i}`, 0)), queue('hot', 0.9)];

    expect(queueManagerPickWorstQueue(queues)).toEqual(queue('hot', 0.9));
  });

  it('breaks a tie by the larger pending', () => {
    const worst = queueManagerPickWorstQueue([
      queue('a', 0.5, 3),
      queue('b', 0.5, 9),
      queue('c', 0.5, 1),
    ]);

    expect(worst?.queueName).toBe('b');
  });

  it('skips queues without a numeric occupancy', () => {
    const worst = queueManagerPickWorstQueue([queue('none', null, 99), queue('a', 0)]);

    expect(worst?.queueName).toBe('a');
  });

  it('is null when no queue has a numeric occupancy', () => {
    expect(queueManagerPickWorstQueue([queue('a', null), queue('b', null)])).toBeNull();
    expect(queueManagerPickWorstQueue([])).toBeNull();
  });
});
