import { RequestContext } from '@aurorajs.dev/core-back';
import { EventEmitter2 } from '@nestjs/event-emitter';

/**
 * Pins the runtime behavior the listeners rely on: a listener reads the context of the code that
 * emitted the event, with no context of its own (design D7). It exercises a real `EventEmitter2`:
 * a mock would assert nothing about `AsyncLocalStorage` propagation.
 */
describe('RequestContext inheritance through EventEmitter2', () => {
  const requestOf = (id: string) => ({
    correlationId: `corr-${id}`,
    actor: { kind: 'account' as const, id },
    impersonatedBy: null,
    tenants: [id],
  });

  const readActor = (): { actor: string | undefined; correlationId: string } => ({
    actor: RequestContext.actor?.id,
    correlationId: RequestContext.correlationId,
  });

  it('a synchronous listener reads the emitter context', () => {
    const emitter = new EventEmitter2();
    const seen: unknown[] = [];
    emitter.on('thing.happened', () => seen.push(readActor()));

    RequestContext.run(requestOf('A'), () => emitter.emit('thing.happened'));

    expect(seen).toEqual([{ actor: 'A', correlationId: 'corr-A' }]);
  });

  it('an `async: true` listener (deferred with setImmediate) reads the emitter context', async () => {
    const emitter = new EventEmitter2();
    const seen: unknown[] = [];
    const done = new Promise<void>((resolve) => {
      emitter.on(
        'thing.happened',
        () => {
          seen.push(readActor());
          resolve();
        },
        { async: true },
      );
    });

    RequestContext.run(requestOf('B'), () => emitter.emit('thing.happened'));
    await done;

    expect(seen).toEqual([{ actor: 'B', correlationId: 'corr-B' }]);
  });

  it('a listener of an event emitted OUTSIDE any context has none: the read throws', () => {
    const emitter = new EventEmitter2();
    const failures: unknown[] = [];
    emitter.on('thing.happened', () => {
      try {
        readActor();
      } catch (error) {
        failures.push(error);
      }
    });

    emitter.emit('thing.happened');

    expect(failures).toHaveLength(1);
  });
});
