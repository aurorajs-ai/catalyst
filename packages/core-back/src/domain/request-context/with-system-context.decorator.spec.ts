import { SetMetadata } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { RequestContext } from './request-context.js';
import { WithSystemContext } from './with-system-context.decorator.js';

const KEY = 'test:schedule';

const readContext = () => ({
  correlationId: RequestContext.correlationId,
  actor: RequestContext.actor,
  impersonatedBy: RequestContext.impersonatedBy,
  tenants: [...RequestContext.tenants],
});

class Jobs {
  @WithSystemContext('o-auth.token-retention')
  run(): ReturnType<typeof readContext> {
    return readContext();
  }

  @WithSystemContext('tools.async')
  async runAsync(multiplier: number): Promise<[number, string]> {
    await new Promise((resolve) => setTimeout(resolve, 1));
    return [multiplier * 2, RequestContext.correlationId];
  }

  // Metadata defined AFTER the wrapper (decorators apply bottom-up): the @nestjs/schedule order.
  @SetMetadata(KEY, 'after')
  @WithSystemContext('order.after')
  metaAfter(): void {}

  // Metadata defined BEFORE the wrapper exists: the wrapper must copy it.
  @WithSystemContext('order.before')
  @SetMetadata(KEY, 'before')
  metaBefore(): void {}
}

describe('WithSystemContext', () => {
  const jobs = new Jobs();

  it('runs the method with the declared system actor and no tenants, with no context open', () => {
    const read = jobs.run();

    expect(read.actor).toEqual({ kind: 'system', id: 'o-auth.token-retention' });
    expect(read.impersonatedBy).toBeNull();
    expect(read.tenants).toEqual([]);
    expect(read.correlationId).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('generates a new correlation id per call', () => {
    expect(jobs.run().correlationId).not.toBe(jobs.run().correlationId);
  });

  it('overrides an enclosing context instead of inheriting it', () => {
    const read = RequestContext.run(
      {
        correlationId: 'outer',
        actor: { kind: 'account', id: 'A' },
        impersonatedBy: null,
        tenants: ['t'],
      },
      () => jobs.run(),
    );

    expect(read.actor?.id).toBe('o-auth.token-retention');
    expect(read.correlationId).not.toBe('outer');
  });

  it('forwards arguments and awaits an async method inside the context', async () => {
    const [doubled, correlationId] = await jobs.runAsync(21);

    expect(doubled).toBe(42);
    expect(correlationId).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('keeps `this` of the instance', () => {
    class WithState {
      value = 'kept';

      @WithSystemContext('x.y')
      read(): string {
        return this.value;
      }
    }

    expect(new WithState().read()).toBe('kept');
  });

  it('keeps metadata defined after the decorator (decorator above)', () => {
    expect(Reflect.getMetadata(KEY, jobs.metaAfter)).toBe('after');
  });

  it('keeps metadata defined before the decorator (decorator below)', () => {
    expect(Reflect.getMetadata(KEY, jobs.metaBefore)).toBe('before');
  });
});
