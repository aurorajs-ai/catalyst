/**
 * Regression test — @Auth class-level placement (authorization bypass fix).
 *
 * Context: AuthorizationPermissionsGuard reads permission metadata via
 *   `this.reflector.get<string[]>('permissions', context.getClass())`
 * — it reads from the CLASS, not the method.
 *
 * The bug: @Auth decorators were placed at METHOD level, which is invisible to
 * the guard's `context.getClass()` lookup. The fix moves them to CLASS level.
 *
 * Why a separate file (not queue-manager.resolver.spec.ts):
 * The existing spec mocks @Auth with a no-op, so Reflect.getMetadata() would
 * always return undefined there — making it useless as a regression guard.
 * This file loads the REAL @Auth decorator and asserts the metadata is stamped
 * on the class itself.
 *
 * TDD regression proof: if @Auth were moved back to method level, the
 * Permissions(...) call would set metadata on the METHOD descriptor, not on the
 * class constructor. Reflect.getMetadata('permissions', TheClass) would return
 * undefined, and every assertion in this file would fail.
 */

import 'reflect-metadata';
import {
  QueueManagerAuthorResolver,
  QueueManagerDestroyResolver,
  QueueManagerOperateResolver,
  QueueManagerReadResolver,
} from './queue-manager.resolver.js';

describe('@Auth class-level metadata — authorization bypass regression', () => {
  /**
   * AuthorizationPermissionsGuard.canActivate() calls:
   *   this.reflector.get<string[]>('permissions', context.getClass())
   *
   * When @Auth is at class level, SetMetadata stamps the constructor → this returns
   * the permission string. When @Auth was at method level, this returns undefined,
   * and the guard's `if (!apiPermissions || apiPermissions.length === 0) return true`
   * branch fires — silently letting every request through.
   */
  it('QueueManagerReadResolver carries queue-manager.read at CLASS level', () => {
    const permissions = Reflect.getMetadata('permissions', QueueManagerReadResolver);
    expect(permissions).toEqual(['queue-manager.read']);
  });

  it('QueueManagerOperateResolver carries queue-manager.operate at CLASS level', () => {
    const permissions = Reflect.getMetadata('permissions', QueueManagerOperateResolver);
    expect(permissions).toEqual(['queue-manager.operate']);
  });

  it('QueueManagerAuthorResolver carries queue-manager.author at CLASS level', () => {
    const permissions = Reflect.getMetadata('permissions', QueueManagerAuthorResolver);
    expect(permissions).toEqual(['queue-manager.author']);
  });

  it('QueueManagerDestroyResolver carries queue-manager.destroy at CLASS level', () => {
    const permissions = Reflect.getMetadata('permissions', QueueManagerDestroyResolver);
    expect(permissions).toEqual(['queue-manager.destroy']);
  });

  /**
   * The two queue-load queries add no permission: they live on the read resolver, so the
   * class-level `queue-manager.read` is what the guard reads for them. A query moved to another
   * tier class (or duplicated into one) would be gated by that class's permission instead.
   */
  it.each(['getQueueLoad', 'getQueueLoadHistory'])(
    '%s lives only on the resolver gated by queue-manager.read',
    (method) => {
      const resolvers = [
        QueueManagerReadResolver,
        QueueManagerOperateResolver,
        QueueManagerAuthorResolver,
        QueueManagerDestroyResolver,
      ];

      const owners = resolvers.filter((resolver) => method in resolver.prototype);

      expect(owners).toEqual([QueueManagerReadResolver]);
      expect(Reflect.getMetadata('permissions', owners[0])).toEqual(['queue-manager.read']);
    },
  );

  /**
   * Explicit regression guard: if metadata were UNDEFINED on the class, the guard
   * short-circuits with `return true` — allowing any authenticated caller to invoke
   * destroy/author/operate mutations regardless of their actual permissions.
   *
   * This assertion ensures that undoing the fix (moving decorators back to method
   * level) would be caught immediately.
   */
  it('no resolver class has undefined class-level permissions (guards against silent bypass)', () => {
    const resolvers = [
      QueueManagerReadResolver,
      QueueManagerOperateResolver,
      QueueManagerAuthorResolver,
      QueueManagerDestroyResolver,
    ];

    for (const resolver of resolvers) {
      const permissions = Reflect.getMetadata('permissions', resolver);
      expect(permissions).toBeDefined();
      expect(Array.isArray(permissions)).toBe(true);
      expect((permissions as string[]).length).toBeGreaterThan(0);
    }
  });
});
