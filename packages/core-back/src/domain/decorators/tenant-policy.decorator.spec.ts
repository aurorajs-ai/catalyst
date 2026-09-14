import { TenantPolicy } from './tenant-policy.decorator';

/**
 * Every case asserts whether the wrapped method ran (and with what) rather than only whether a
 * throw happened — per design D9's test-quality bar, and mirroring `tenant-constraint.decorator.spec.ts`.
 */
describe('TenantPolicy', () => {
  const dTenants = ['T1', 'T2'];

  class ScalarTarget {
    handlerSpy = jest.fn((..._args: unknown[]) => undefined);

    // Payload-first default shape: `main(payload, account, ...)`.
    @TenantPolicy()
    main(payload: unknown, account: unknown, meta?: unknown): unknown {
      return this.handlerSpy(payload, account, meta);
    }
  }

  class ArrayColumnTarget {
    handlerSpy = jest.fn((..._args: unknown[]) => undefined);

    @TenantPolicy({ targetProperty: 'tenantIds', isArray: true })
    main(payload: unknown, account: unknown): unknown {
      return this.handlerSpy(payload, account);
    }
  }

  class NonDefaultIndicesTarget {
    handlerSpy = jest.fn((..._args: unknown[]) => undefined);

    @TenantPolicy({ payloadIndex: 1, accountIndex: 2 })
    main(other: unknown, payload: unknown, account: unknown): unknown {
      return this.handlerSpy(other, payload, account);
    }
  }

  // FIX 2 (judgment-day round 1): the shape a generated UPDATE template emits.
  class UpdateStyleTarget {
    handlerSpy = jest.fn((..._args: unknown[]) => undefined);

    @TenantPolicy({ requireProperty: false })
    main(payload: unknown, account: unknown, meta?: unknown): unknown {
      return this.handlerSpy(payload, account, meta);
    }
  }

  it('(a) scalar payload whose tenant value is inside the caller scope passes through', () => {
    const target = new ScalarTarget();
    const account = { dTenants };
    const payload = { id: 'c1', tenantId: 'T1' };

    target.main(payload, account, undefined);

    expect(target.handlerSpy).toHaveBeenCalledWith(payload, account, undefined);
  });

  it('(b) scalar payload with a foreign tenant throws and the wrapped method is NEVER invoked', () => {
    const target = new ScalarTarget();
    const account = { dTenants };
    const payload = { id: 'c1', tenantId: 'T3' };

    expect(() => target.main(payload, account, undefined)).toThrow();
    expect(target.handlerSpy).not.toHaveBeenCalled();
  });

  it('(c) array payload where ONE of three items is foreign rejects the WHOLE call', () => {
    const target = new ScalarTarget();
    const account = { dTenants };
    const payload = [
      { id: 'c1', tenantId: 'T1' },
      { id: 'c2', tenantId: 'T2' },
      { id: 'c3', tenantId: 'T3' },
    ];

    expect(() => target.main(payload, account, undefined)).toThrow();
    expect(target.handlerSpy).not.toHaveBeenCalled();
  });

  it('(d) a payload missing the tenant property throws a bad-request naming the property, never "no restriction"', () => {
    const target = new ScalarTarget();
    const account = { dTenants };
    const payload = { id: 'c1' };

    expect(() => target.main(payload, account, undefined)).toThrow(/tenantId/);
    expect(target.handlerSpy).not.toHaveBeenCalled();
  });

  it('(e) multi-valued column: a payload set not wholly contained in the caller scope is rejected', () => {
    const target = new ArrayColumnTarget();
    const account = { dTenants: ['T1'] };
    const payload = { id: 'c1', tenantIds: ['T1', 'T3'] };

    expect(() => target.main(payload, account)).toThrow();
    expect(target.handlerSpy).not.toHaveBeenCalled();
  });

  it('(e-contained) multi-valued column: a wholly-contained payload set passes through', () => {
    const target = new ArrayColumnTarget();
    const account = { dTenants: ['T1', 'T2'] };
    const payload = { id: 'c1', tenantIds: ['T1', 'T2'] };

    target.main(payload, account);

    expect(target.handlerSpy).toHaveBeenCalledWith(payload, account);
  });

  it('(e-empty) multi-valued column: an EMPTY payload tenant array is rejected, even for a caller with a non-empty scope', () => {
    // Arr.contained([], anything) is vacuously true (every element of the empty set is
    // trivially "contained"), so without an explicit guard an empty tenantIds array would pass
    // isInScope for ANY caller — including one whose OWN dTenants is empty. This is the security
    // review's VULN3: a payload naming NO tenant must never be treated as "in scope everywhere".
    const target = new ArrayColumnTarget();
    const account = { dTenants: ['T1', 'T2'] };
    const payload = { id: 'c1', tenantIds: [] as string[] };

    expect(() => target.main(payload, account)).toThrow();
    expect(target.handlerSpy).not.toHaveBeenCalled();
  });

  it('(e-empty-and-empty-scope) multi-valued column: an EMPTY payload array is rejected even when the caller scope is ALSO empty', () => {
    // The most dangerous compounded case (VULN3 + Vuln1's write-side row takeover): both sides
    // empty must still reject, never "vacuously match".
    const target = new ArrayColumnTarget();
    const account = { dTenants: [] as string[] };
    const payload = { id: 'c1', tenantIds: [] as string[] };

    expect(() => target.main(payload, account)).toThrow();
    expect(target.handlerSpy).not.toHaveBeenCalled();
  });

  it('(f) no account at the declared accountIndex throws, method not invoked', () => {
    const target = new ScalarTarget();
    const payload = { id: 'c1', tenantId: 'T1' };

    expect(() => target.main(payload, undefined, undefined)).toThrow();
    expect(target.handlerSpy).not.toHaveBeenCalled();
  });

  it('(g) an empty dTenants rejects any payload (fail closed)', () => {
    const target = new ScalarTarget();
    const account = { dTenants: [] as string[] };
    const payload = { id: 'c1', tenantId: 'T1' };

    expect(() => target.main(payload, account, undefined)).toThrow();
    expect(target.handlerSpy).not.toHaveBeenCalled();
  });

  it('(h) non-default indices are honored', () => {
    const target = new NonDefaultIndicesTarget();
    const account = { dTenants };
    const payload = { id: 'c1', tenantId: 'T1' };

    target.main('unrelated', payload, account);

    expect(target.handlerSpy).toHaveBeenCalledWith('unrelated', payload, account);
  });

  // FIX 2 (judgment-day round 1): `requireProperty: false` — the option generated UPDATE
  // templates pass, since the row is already scoped by `@TenantConstraint`.

  it('(j) requireProperty: false — a payload OMITTING the tenant property passes through (an update that does not touch it)', () => {
    const target = new UpdateStyleTarget();
    const account = { dTenants };
    const payload = { id: 'c1', lastName: 'Changed' }; // no tenantId at all

    target.main(payload, account, undefined);

    expect(target.handlerSpy).toHaveBeenCalledWith(payload, account, undefined);
  });

  it('(k) requireProperty: false — a PRESENT, in-scope tenant value still passes through', () => {
    const target = new UpdateStyleTarget();
    const account = { dTenants };
    const payload = { id: 'c1', tenantId: 'T1' };

    target.main(payload, account, undefined);

    expect(target.handlerSpy).toHaveBeenCalledWith(payload, account, undefined);
  });

  it('(l) requireProperty: false — a PRESENT, out-of-scope tenant value is STILL rejected (only "missing" is relaxed)', () => {
    const target = new UpdateStyleTarget();
    const account = { dTenants };
    const payload = { id: 'c1', tenantId: 'T3' };

    expect(() => target.main(payload, account, undefined)).toThrow();
    expect(target.handlerSpy).not.toHaveBeenCalled();
  });

  it('(m) requireProperty: false — one bulk item omitting the property and another out-of-scope still rejects the whole call', () => {
    const target = new UpdateStyleTarget();
    const account = { dTenants };
    const payload = [{ id: 'c1' }, { id: 'c2', tenantId: 'T3' }];

    expect(() => target.main(payload, account, undefined)).toThrow();
    expect(target.handlerSpy).not.toHaveBeenCalled();
  });

  it('(i) the error carries the design D7 translation key, never the legacy error.107', () => {
    const target = new ScalarTarget();
    const account = { dTenants };
    const payload = { id: 'c1', tenantId: 'T3' };

    expect.assertions(2);
    try {
      target.main(payload, account, undefined);
    } catch (error) {
      const response = (error as { getResponse: () => Record<string, unknown> }).getResponse();
      expect(response.translation).toBe('Errors.TenantScopeViolation');
      expect(response.translation).not.toBe('error.107');
    }
  });
});
