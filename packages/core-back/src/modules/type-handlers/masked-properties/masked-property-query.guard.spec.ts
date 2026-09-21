import { DEFAULT_MAX_DEPTH, QueryStatement } from '../../../domain/persistence/query-dsl/index.js';
import { FieldSchema } from '../shared/type-handler.types.js';
import type { MaskedPropertyQueryExemption } from './masked-property-exemption.js';
import { unsafeAllowMaskedPropertyQuery } from './masked-property-exemption.js';
import { MaskedPropertyQueryError } from './masked-property-query.error.js';
import { assertNoMaskedPropertyReferences } from './masked-property-query.guard.js';
import {
  MASKED_PROPERTY_TYPES,
  registerMaskedPropertySchemas,
} from './masked-property-registry.js';

const IamUserSchema: FieldSchema[] = [
  { name: 'id', type: 'id', nullable: false },
  { name: 'name', type: 'varchar', nullable: false, maxLength: 128 },
  { name: 'password', type: 'password', nullable: false, maxLength: 255 },
  { name: 'rememberToken', type: 'secret', nullable: true, maxLength: 255 },
];

/**
 * A SELF-REFERENTIAL relation, exactly the shape `IamTenant.parent` has in the real application
 * (`target: () => IamTenantFieldSchema`). The same cycle exists as the mutual `IamUser.account` /
 * `IamAccount.user` pair. A dot-path can therefore walk it without bound.
 */
const SelfReferentialSchema: FieldSchema[] = [
  { name: 'id', type: 'id', nullable: false },
  { name: 'name', type: 'varchar', nullable: false, maxLength: 128 },
  { name: 'secretField', type: 'secret', nullable: true, maxLength: 255 },
  {
    name: 'parent',
    type: 'relation',
    cardinality: 'one',
    target: (): FieldSchema[] => SelfReferentialSchema,
  },
];

const OAuthAccessTokenSchema: FieldSchema[] = [
  { name: 'id', type: 'id', nullable: false },
  { name: 'accountId', type: 'id', nullable: true },
  { name: 'token', type: 'secret', nullable: false, maxLength: 2048 },
  { name: 'name', type: 'varchar', nullable: true, maxLength: 128 },
  {
    name: 'user',
    type: 'relation',
    cardinality: 'one',
    target: () => IamUserSchema,
  },
];

/** encrypted-property-type: covers `encrypted` on the same terms as `secret`/`password`. */
const OAuthCredentialSchema: FieldSchema[] = [
  { name: 'id', type: 'id', nullable: false },
  { name: 'mailboxPassword', type: 'encrypted', nullable: true, maxLength: 200 },
  { name: 'name', type: 'varchar', nullable: true, maxLength: 128 },
];

/**
 * Shares the property NAME `token` with `OAuthAccessTokenSchema` but is a DIFFERENT aggregate that
 * OWNS its own `token` column — the exact shape `masked-property-exemption.ts`'s doc claims is
 * scoped out: an exemption naming `OAuthRefreshToken.token` must not also unlock
 * `accessToken.token` reached by relation from this root.
 */
const OAuthRefreshTokenSchema: FieldSchema[] = [
  { name: 'id', type: 'id', nullable: false },
  { name: 'token', type: 'secret', nullable: false, maxLength: 2048 },
  {
    name: 'accessToken',
    type: 'relation',
    cardinality: 'one',
    target: (): FieldSchema[] => OAuthAccessTokenSchema,
  },
];

beforeEach(() => {
  registerMaskedPropertySchemas({
    IamUser: IamUserSchema,
    OAuthAccessToken: OAuthAccessTokenSchema,
    OAuthRefreshToken: OAuthRefreshTokenSchema,
    SelfReferential: SelfReferentialSchema,
    OAuthCredential: OAuthCredentialSchema,
  });
});

describe('assertNoMaskedPropertyReferences — where', () => {
  it('rejects a masked property as a direct predicate key', () => {
    const statement: QueryStatement = { where: { token: { eq: 'x' } } };

    expect(() => assertNoMaskedPropertyReferences('OAuthAccessToken', statement)).toThrow(
      MaskedPropertyQueryError,
    );
  });

  it('rejects a masked property nested under "and"', () => {
    const statement: QueryStatement = {
      where: { and: [{ id: { eq: '1' } }, { token: { iLike: 'a%' } }] },
    };

    expect(() => assertNoMaskedPropertyReferences('OAuthAccessToken', statement)).toThrow(
      MaskedPropertyQueryError,
    );
  });

  it('rejects a masked property nested under "or"', () => {
    const statement: QueryStatement = {
      where: { or: [{ token: { eq: 'x' } }, { id: { eq: '1' } }] },
    };

    expect(() => assertNoMaskedPropertyReferences('OAuthAccessToken', statement)).toThrow(
      MaskedPropertyQueryError,
    );
  });

  it('rejects a masked property nested under "not"', () => {
    const statement: QueryStatement = { where: { not: { token: { isNull: false } } } };

    expect(() => assertNoMaskedPropertyReferences('OAuthAccessToken', statement)).toThrow(
      MaskedPropertyQueryError,
    );
  });

  it('rejects a masked property nested under a relation key, resolved through the target schema', () => {
    const statement: QueryStatement = {
      where: { user: { password: { iLike: '$2b$%' } } },
    };

    expect(() => assertNoMaskedPropertyReferences('OAuthAccessToken', statement)).toThrow(
      MaskedPropertyQueryError,
    );
  });

  it('passes an unmasked property untouched', () => {
    const statement: QueryStatement = { where: { id: { eq: '1' }, name: { iLike: 'a%' } } };

    expect(() => assertNoMaskedPropertyReferences('OAuthAccessToken', statement)).not.toThrow();
  });

  it("rejects a relations node's OWN where clause on a masked column (spec: 'A relations node's own clauses are covered')", () => {
    // Distinct from the "relation key inside `where`" case above (`where: { user: { password: ... } }`,
    // an EXISTS filter on the PARENT expressed through `where`) and from the "relations node's own
    // ORDER" case below: this is the relations BLOCK's own children-filter — `relations: { user: {
    // where: {...} } }` — the exact shape masked-property-query-guard's spec names verbatim
    // (`relations: { user: { where: { rememberToken: { isNull: false } } } }`). Routed through
    // `assertRelationsBlockSafe`, not `assertWhereClauseSafe`'s relation-key branch.
    const statement: QueryStatement = {
      relations: { user: { where: { rememberToken: { isNull: false } } } },
    };

    expect(() => assertNoMaskedPropertyReferences('OAuthAccessToken', statement)).toThrow(
      MaskedPropertyQueryError,
    );
  });
});

describe('assertNoMaskedPropertyReferences — order', () => {
  it('rejects a masked OrderClause.field', () => {
    const statement: QueryStatement = { order: [{ field: 'token', dir: 'asc' }] };

    expect(() => assertNoMaskedPropertyReferences('OAuthAccessToken', statement)).toThrow(
      MaskedPropertyQueryError,
    );
  });

  it('rejects a dot-path resolving to a relation target masked property', () => {
    const statement: QueryStatement = { order: [{ field: 'user.password', dir: 'asc' }] };

    expect(() => assertNoMaskedPropertyReferences('OAuthAccessToken', statement)).toThrow(
      MaskedPropertyQueryError,
    );
  });

  it("rejects a relations node's own order on a masked column", () => {
    const statement: QueryStatement = {
      relations: { user: { order: [{ field: 'password', dir: 'asc' }] } },
    };

    expect(() => assertNoMaskedPropertyReferences('OAuthAccessToken', statement)).toThrow(
      MaskedPropertyQueryError,
    );
  });

  it('passes an unmasked order field untouched', () => {
    const statement: QueryStatement = { order: [{ field: 'name', dir: 'asc' }] };

    expect(() => assertNoMaskedPropertyReferences('OAuthAccessToken', statement)).not.toThrow();
  });
});

describe('assertNoMaskedPropertyReferences — aggregation', () => {
  it('rejects a masked AggregationBlock.fields[].field', () => {
    const statement: QueryStatement = {
      aggregation: { fields: [{ fn: 'max', field: 'token', as: 'stolen' }] },
    };

    expect(() => assertNoMaskedPropertyReferences('OAuthAccessToken', statement)).toThrow(
      MaskedPropertyQueryError,
    );
  });

  it('rejects a masked groupBy entry', () => {
    const statement: QueryStatement = {
      aggregation: { fields: [{ fn: 'count', field: 'id' }], groupBy: ['token'] },
    };

    expect(() => assertNoMaskedPropertyReferences('OAuthAccessToken', statement)).toThrow(
      MaskedPropertyQueryError,
    );
  });

  it('allows an alias named after a masked property — the alias is never the subject of the check', () => {
    const statement: QueryStatement = {
      aggregation: { fields: [{ fn: 'max', field: 'id', as: 'token' }] },
    };

    expect(() => assertNoMaskedPropertyReferences('OAuthAccessToken', statement)).not.toThrow();
  });
});

describe('assertNoMaskedPropertyReferences — encrypted is rejected on the same terms as secret (add-encrypted-property-type)', () => {
  it('rejects an encrypted property as a direct predicate key (where)', () => {
    const statement: QueryStatement = { where: { mailboxPassword: { eq: 'x' } } };

    expect(() => assertNoMaskedPropertyReferences('OAuthCredential', statement)).toThrow(
      MaskedPropertyQueryError,
    );
  });

  it('rejects an encrypted OrderClause.field (order)', () => {
    const statement: QueryStatement = { order: [{ field: 'mailboxPassword', dir: 'asc' }] };

    expect(() => assertNoMaskedPropertyReferences('OAuthCredential', statement)).toThrow(
      MaskedPropertyQueryError,
    );
  });

  it('rejects an encrypted AggregationBlock.fields[].field (aggregation)', () => {
    const statement: QueryStatement = {
      aggregation: { fields: [{ fn: 'max', field: 'mailboxPassword', as: 'stolen' }] },
    };

    expect(() => assertNoMaskedPropertyReferences('OAuthCredential', statement)).toThrow(
      MaskedPropertyQueryError,
    );
  });

  it('rejects an encrypted groupBy entry', () => {
    const statement: QueryStatement = {
      aggregation: { fields: [{ fn: 'count', field: 'id' }], groupBy: ['mailboxPassword'] },
    };

    expect(() => assertNoMaskedPropertyReferences('OAuthCredential', statement)).toThrow(
      MaskedPropertyQueryError,
    );
  });

  it('produces the SAME 403 body shape a secret reference produces', () => {
    const encryptedStatement: QueryStatement = { where: { mailboxPassword: { eq: 'x' } } };
    const secretStatement: QueryStatement = { where: { token: { eq: 'x' } } };

    expect.assertions(2);
    let encryptedResponse: unknown;
    let secretResponse: unknown;
    try {
      assertNoMaskedPropertyReferences('OAuthCredential', encryptedStatement);
    } catch (error) {
      encryptedResponse = (error as MaskedPropertyQueryError).getResponse();
    }
    try {
      assertNoMaskedPropertyReferences('OAuthAccessToken', secretStatement);
    } catch (error) {
      secretResponse = (error as MaskedPropertyQueryError).getResponse();
    }

    expect(encryptedResponse).toMatchObject({
      statusCode: 403,
      error: 'Forbidden',
      translation: 'Errors.MaskedPropertyNotQueryable',
    });
    expect(secretResponse).toMatchObject({
      statusCode: 403,
      error: 'Forbidden',
      translation: 'Errors.MaskedPropertyNotQueryable',
    });
  });
});

describe('assertNoMaskedPropertyReferences — exemption and bounds', () => {
  it('an exemption naming the property allows it', () => {
    const statement: QueryStatement = { where: { token: { eq: 'x' } } };
    const exemption = unsafeAllowMaskedPropertyQuery({
      aggregate: 'OAuthAccessToken',
      properties: ['token'],
      reason: 'test',
    });

    expect(() =>
      assertNoMaskedPropertyReferences('OAuthAccessToken', statement, exemption),
    ).not.toThrow();
  });

  it('an exemption naming a DIFFERENT property does not cover the one used', () => {
    const statement: QueryStatement = { where: { token: { eq: 'x' } } };
    const exemption = unsafeAllowMaskedPropertyQuery({
      aggregate: 'OAuthAccessToken',
      properties: ['name'],
      reason: 'unrelated',
    });

    expect(() =>
      assertNoMaskedPropertyReferences('OAuthAccessToken', statement, exemption),
    ).toThrow(MaskedPropertyQueryError);
  });

  it('an exemption naming the property covers it on a relation target too — scoped to the OWNING aggregate', () => {
    // Corrected by masked-property-guard-hardening: `password` is OWNED by `IamUser`, not by the
    // root `OAuthAccessToken` the walk started from — an exemption must be scoped to the aggregate
    // that actually declares the property, even when it is reached by relation.
    const statement: QueryStatement = { where: { user: { password: { eq: 'x' } } } };
    const exemption = unsafeAllowMaskedPropertyQuery({
      aggregate: 'IamUser',
      properties: ['password'],
      reason: 'test',
    });

    expect(() =>
      assertNoMaskedPropertyReferences('OAuthAccessToken', statement, exemption),
    ).not.toThrow();
  });

  it('an exemption scoped to the ROOT aggregate does NOT cover a relation-reached property OWNED by a different aggregate', () => {
    // The inverse of the test above, and the exact vulnerability masked-property-guard-hardening
    // closes: before the fix, `exemptionCovers` was checked against the ROOT aggregate name
    // (`OAuthAccessToken`) for every hop, so an exemption scoped to the root leaked onto ANY
    // relation target's same-named property.
    const statement: QueryStatement = { where: { user: { password: { eq: 'x' } } } };
    const exemption = unsafeAllowMaskedPropertyQuery({
      aggregate: 'OAuthAccessToken',
      properties: ['password'],
      reason: 'wrongly scoped to the root instead of the owning aggregate',
    });

    expect(() =>
      assertNoMaskedPropertyReferences('OAuthAccessToken', statement, exemption),
    ).toThrow(MaskedPropertyQueryError);
  });

  it('an exemption scoped to a DIFFERENT aggregate does not unlock the same property name here', () => {
    const statement: QueryStatement = { where: { token: { eq: 'x' } } };
    const exemption = unsafeAllowMaskedPropertyQuery({
      aggregate: 'OAuthRefreshToken',
      properties: ['token'],
      reason: 'scoped to the refresh token, not the access token',
    });

    expect(() =>
      assertNoMaskedPropertyReferences('OAuthAccessToken', statement, exemption),
    ).toThrow(MaskedPropertyQueryError);
  });

  it('an exemption scoped to the ROOT aggregate does NOT cover a masked property OWNED by a relation target reached from that root', () => {
    // FIX (masked-property-guard-hardening): the exemption is scoped to the aggregate that OWNS
    // the masked property, never to whichever aggregate the walk started from. `token` is a
    // property name shared by BOTH `OAuthRefreshToken` and `OAuthAccessToken` — an exemption
    // scoped to the root must not leak across the relation edge onto the child's OWN `token`.
    const statement: QueryStatement = { where: { accessToken: { token: { eq: 'x' } } } };
    const exemption = unsafeAllowMaskedPropertyQuery({
      aggregate: 'OAuthRefreshToken',
      properties: ['token'],
      reason: 'scoped to the refresh token itself, not the access token reached by relation',
    });

    expect(() =>
      assertNoMaskedPropertyReferences('OAuthRefreshToken', statement, exemption),
    ).toThrow(MaskedPropertyQueryError);
  });

  it('an exemption scoped to the OWNING aggregate DOES cover that same relation-reached property', () => {
    const statement: QueryStatement = { where: { accessToken: { token: { eq: 'x' } } } };
    const exemption = unsafeAllowMaskedPropertyQuery({
      aggregate: 'OAuthAccessToken',
      properties: ['token'],
      reason: 'scoped to the aggregate that actually owns the token column',
    });

    expect(() =>
      assertNoMaskedPropertyReferences('OAuthRefreshToken', statement, exemption),
    ).not.toThrow();
  });

  it('a relation-reached rejection reports the OWNING aggregate in params.aggregate, not the root', () => {
    const statement: QueryStatement = { where: { accessToken: { token: { eq: 'x' } } } };

    expect.assertions(1);
    try {
      assertNoMaskedPropertyReferences('OAuthRefreshToken', statement);
    } catch (error) {
      expect((error as MaskedPropertyQueryError).getResponse()).toMatchObject({
        params: { property: 'token', aggregate: 'OAuthAccessToken' },
      });
    }
  });

  it('a forged exemption (object literal cast to the branded type) does not unlock anything', () => {
    const statement: QueryStatement = { where: { token: { eq: 'x' } } };
    const forged = {
      aggregate: 'OAuthAccessToken',
      properties: ['token'],
      reason: 'forged',
    } as unknown as MaskedPropertyQueryExemption;

    expect(() => assertNoMaskedPropertyReferences('OAuthAccessToken', statement, forged)).toThrow(
      MaskedPropertyQueryError,
    );
  });

  it('an unregistered aggregate short-circuits with no walk (fail-open boundary)', () => {
    const statement: QueryStatement = { where: { token: { eq: 'x' } } };

    expect(() =>
      assertNoMaskedPropertyReferences('SomeUnregisteredAggregate', statement),
    ).not.toThrow();
  });

  it('still catches a masked reference nested WITHIN the depth cap (does not stop checking early)', () => {
    // 5 `and` wrappers around the masked leaf — comfortably inside DEFAULT_MAX_DEPTH (10).
    let where: QueryStatement['where'] = { token: { eq: 'x' } };
    for (let depth = 0; depth < 5; depth += 1) {
      where = { and: [where] };
    }

    expect(() => assertNoMaskedPropertyReferences('OAuthAccessToken', { where })).toThrow(
      MaskedPropertyQueryError,
    );
  });

  it('a statement nested far beyond the DSL max depth does not stack-overflow the guard', () => {
    // 5000 `and` wrappers — the DSL validator (a separate seam, not exercised here) would already
    // reject a statement this deep before it ever reaches the guard in production; this test only
    // proves the guard's OWN recursion is capped and never throws a RangeError (stack overflow),
    // regardless of what is buried at the bottom.
    let where: QueryStatement['where'] = { token: { eq: 'x' } };
    for (let depth = 0; depth < 5000; depth += 1) {
      where = { and: [where] };
    }

    expect(() => assertNoMaskedPropertyReferences('OAuthAccessToken', { where })).not.toThrow(
      RangeError,
    );
  });
});

describe('assertNoMaskedPropertyReferences — an unresolvable field name is left to the criteria layer, not the DSL validator', () => {
  // Distinct from the "malformed statement" describe block below: these two shapes are NOT
  // type-malformed — `QueryDslValidator` is schema-agnostic (per the capability's own requirement)
  // and accepts a `where` key or a `groupBy` string of any shape. They name a field/relation chain
  // that does not exist on THIS schema, so `schema.find` finds no match, there is nothing to
  // reject, and the statement proceeds untouched to `DrizzleCriteria` — which is where its eventual
  // (unannotated) failure comes from. See the header comment on `isWalkableObject` for the full
  // reasoning this pins.
  it('a dot-path used as a literal where key matches no field and is left untouched', () => {
    const statement = {
      where: { 'accessToken.token': { iLike: 'x%' } },
    } as unknown as QueryStatement;

    expect(() => assertNoMaskedPropertyReferences('OAuthAccessToken', statement)).not.toThrow();
  });

  it('a groupBy entry naming a nonexistent relation chain matches no field and is left untouched', () => {
    const statement: QueryStatement = {
      aggregation: {
        fields: [{ fn: 'count', field: 'id' }],
        groupBy: ['accessToken.accessToken.token'],
      },
    };

    expect(() => assertNoMaskedPropertyReferences('OAuthAccessToken', statement)).not.toThrow();
  });
});

describe('assertNoMaskedPropertyReferences — the masked-type set has ONE source of truth', () => {
  // Data-driven over the registry's exported `MASKED_PROPERTY_TYPES`, so the ENFORCEMENT POINT can
  // never fall behind the declaration: adding a third masked type to that const without teaching
  // the guard about it puts this test red instead of silently leaving the new type queryable.
  it.each([...MASKED_PROPERTY_TYPES])(
    'rejects a "%s"-typed property referenced from where',
    (maskedType) => {
      registerMaskedPropertySchemas({
        Probe: [
          { name: 'id', type: 'id', nullable: false },
          { name: 'probe', type: maskedType, nullable: true },
        ],
      });

      expect(() =>
        assertNoMaskedPropertyReferences('Probe', { where: { probe: { eq: 'x' } } }),
      ).toThrow(MaskedPropertyQueryError);
    },
  );
});

describe('assertNoMaskedPropertyReferences — a malformed statement is left to the DSL validator', () => {
  // The guard runs on the hook seam, which sees the statement BEFORE `QueryDslValidator.validate`
  // — and the REST body is untyped with no ValidationPipe. A shape the DSL would reject must
  // therefore fall THROUGH this guard untouched, so the caller still gets the validator's own
  // path-annotated `QueryDslError` instead of an anonymous TypeError from inside a guard loop.
  it('an aggregation block with no fields array does not throw from the guard', () => {
    const statement = { aggregation: {} } as QueryStatement;

    expect(() => assertNoMaskedPropertyReferences('OAuthAccessToken', statement)).not.toThrow();
  });

  it('a non-array order does not throw from the guard', () => {
    const statement = { order: 123 } as unknown as QueryStatement;

    expect(() => assertNoMaskedPropertyReferences('OAuthAccessToken', statement)).not.toThrow();
  });

  it('a null relation node does not throw from the guard', () => {
    const statement = { relations: { user: null } } as unknown as QueryStatement;

    expect(() => assertNoMaskedPropertyReferences('OAuthAccessToken', statement)).not.toThrow();
  });

  it('a non-object where does not throw from the guard', () => {
    const statement = { where: 'not-an-object' } as unknown as QueryStatement;

    expect(() => assertNoMaskedPropertyReferences('OAuthAccessToken', statement)).not.toThrow();
  });

  it('a non-array "and" value does not throw from the guard', () => {
    const statement = { where: { and: { token: { eq: 'x' } } } } as unknown as QueryStatement;

    expect(() => assertNoMaskedPropertyReferences('OAuthAccessToken', statement)).not.toThrow();
  });

  it('a non-string order field and a non-string groupBy entry do not throw from the guard', () => {
    const statement = {
      order: [{ dir: 'asc' }],
      aggregation: { fields: [{ fn: 'count' }], groupBy: [7] },
    } as unknown as QueryStatement;

    expect(() => assertNoMaskedPropertyReferences('OAuthAccessToken', statement)).not.toThrow();
  });
});

describe('assertNoMaskedPropertyReferences — dot-path recursion is bounded like every other walker', () => {
  // `assertDotPathSafe` USED to recurse once per dot SEGMENT and re-split the remainder each frame.
  // On a self-referential relation (`IamTenant.parent`, or the mutual `IamUser.account` /
  // `IamAccount.user` pair) a caller holding only that module's `get` permission drove thousands of
  // frames plus quadratic string work from inside a single request body — a RangeError surfaced as
  // a generic 500, and cheap CPU amplification. It is now an ITERATIVE `indexOf` walk capped at
  // DEFAULT_MAX_DEPTH, like every other walker and like the spec claims: at most
  // DEFAULT_MAX_DEPTH + 1 segments are read, whatever the length of the path. These tests pin that
  // shape.
  const deepParentPath = (segments: number): string =>
    `${Array.from({ length: segments }, () => 'parent').join('.')}.name`;

  it('does not blow the stack on a dot-path far beyond the DSL max depth (order)', () => {
    const statement: QueryStatement = {
      order: [{ field: deepParentPath(20000), dir: 'asc' }],
    };

    expect(() => assertNoMaskedPropertyReferences('SelfReferential', statement)).not.toThrow(
      RangeError,
    );
  });

  it('does not blow the stack on a dot-path far beyond the DSL max depth (aggregation groupBy)', () => {
    const statement: QueryStatement = {
      aggregation: { fields: [{ fn: 'count', field: 'id' }], groupBy: [deepParentPath(20000)] },
    };

    expect(() => assertNoMaskedPropertyReferences('SelfReferential', statement)).not.toThrow(
      RangeError,
    );
  });

  it('still rejects a masked property reached through a dot-path INSIDE the cap', () => {
    const statement: QueryStatement = {
      order: [{ field: 'parent.parent.secretField', dir: 'asc' }],
    };

    expect(() => assertNoMaskedPropertyReferences('SelfReferential', statement)).toThrow(
      MaskedPropertyQueryError,
    );
  });

  it('still rejects a masked property at the very edge of the cap', () => {
    // DEFAULT_MAX_DEPTH hops of `parent`, then the masked leaf — the last path still checked.
    const path = `${Array.from({ length: DEFAULT_MAX_DEPTH }, () => 'parent').join('.')}.secretField`;
    const statement: QueryStatement = { order: [{ field: path, dir: 'asc' }] };

    expect(() => assertNoMaskedPropertyReferences('SelfReferential', statement)).toThrow(
      MaskedPropertyQueryError,
    );
  });

  it('never materializes the whole path via String.prototype.split — the walk is indexOf-based, not split-then-index', () => {
    // The 20000-segment "does not blow the stack" tests above pass EQUALLY for the real
    // `indexOf`-walking implementation and for a hypothetical `dotPath.split('.')`-then-index
    // variant: neither overflows the stack, because both still cap the number of SEGMENTS they
    // act on at DEFAULT_MAX_DEPTH + 1. They do NOT distinguish the two implementations, even
    // though only one of them honours the spec sentence this file's own JSDoc quotes: "the work
    // it performs SHALL stay bounded by the recursion maximum, NOT by the length of the path." A
    // `.split('.')` on a 20000-segment string is O(path length) — it allocates and walks an array
    // of 20000 strings before the loop below ever runs its first iteration — so it is bounded BY
    // the length of the path, exactly what the spec forbids, even though it happens to survive
    // this test's stack-overflow check.
    //
    // `assertDotPathSafe`'s own JSDoc names the mechanism directly ("this walks with `indexOf`
    // instead of splitting first"), so this test pins that mechanism white-box: no path segment
    // walk in this module may call `String.prototype.split`. That is a stronger, honest
    // replacement for a black-box assertion that cannot tell the two implementations apart.
    const splitSpy = vi.spyOn(String.prototype, 'split');
    try {
      const statement: QueryStatement = {
        order: [{ field: deepParentPath(20000), dir: 'asc' }],
      };

      assertNoMaskedPropertyReferences('SelfReferential', statement);

      expect(splitSpy).not.toHaveBeenCalled();
    } finally {
      splitSpy.mockRestore();
    }
  });
});
