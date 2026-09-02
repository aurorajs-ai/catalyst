"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const query_dsl_1 = require("../../../domain/persistence/query-dsl");
const masked_property_exemption_1 = require("./masked-property-exemption");
const masked_property_query_error_1 = require("./masked-property-query.error");
const masked_property_query_guard_1 = require("./masked-property-query.guard");
const masked_property_registry_1 = require("./masked-property-registry");
const IamUserSchema = [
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
const SelfReferentialSchema = [
    { name: 'id', type: 'id', nullable: false },
    { name: 'name', type: 'varchar', nullable: false, maxLength: 128 },
    { name: 'secretField', type: 'secret', nullable: true, maxLength: 255 },
    {
        name: 'parent',
        type: 'relation',
        cardinality: 'one',
        target: () => SelfReferentialSchema,
    },
];
const OAuthAccessTokenSchema = [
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
beforeEach(() => {
    (0, masked_property_registry_1.registerMaskedPropertySchemas)({
        IamUser: IamUserSchema,
        OAuthAccessToken: OAuthAccessTokenSchema,
        SelfReferential: SelfReferentialSchema,
    });
});
describe('assertNoMaskedPropertyReferences — where', () => {
    it('rejects a masked property as a direct predicate key', () => {
        const statement = { where: { token: { eq: 'x' } } };
        expect(() => (0, masked_property_query_guard_1.assertNoMaskedPropertyReferences)('OAuthAccessToken', statement)).toThrow(masked_property_query_error_1.MaskedPropertyQueryError);
    });
    it('rejects a masked property nested under "and"', () => {
        const statement = {
            where: { and: [{ id: { eq: '1' } }, { token: { iLike: 'a%' } }] },
        };
        expect(() => (0, masked_property_query_guard_1.assertNoMaskedPropertyReferences)('OAuthAccessToken', statement)).toThrow(masked_property_query_error_1.MaskedPropertyQueryError);
    });
    it('rejects a masked property nested under "or"', () => {
        const statement = {
            where: { or: [{ token: { eq: 'x' } }, { id: { eq: '1' } }] },
        };
        expect(() => (0, masked_property_query_guard_1.assertNoMaskedPropertyReferences)('OAuthAccessToken', statement)).toThrow(masked_property_query_error_1.MaskedPropertyQueryError);
    });
    it('rejects a masked property nested under "not"', () => {
        const statement = { where: { not: { token: { isNull: false } } } };
        expect(() => (0, masked_property_query_guard_1.assertNoMaskedPropertyReferences)('OAuthAccessToken', statement)).toThrow(masked_property_query_error_1.MaskedPropertyQueryError);
    });
    it('rejects a masked property nested under a relation key, resolved through the target schema', () => {
        const statement = {
            where: { user: { password: { iLike: '$2b$%' } } },
        };
        expect(() => (0, masked_property_query_guard_1.assertNoMaskedPropertyReferences)('OAuthAccessToken', statement)).toThrow(masked_property_query_error_1.MaskedPropertyQueryError);
    });
    it('passes an unmasked property untouched', () => {
        const statement = { where: { id: { eq: '1' }, name: { iLike: 'a%' } } };
        expect(() => (0, masked_property_query_guard_1.assertNoMaskedPropertyReferences)('OAuthAccessToken', statement)).not.toThrow();
    });
    it("rejects a relations node's OWN where clause on a masked column (spec: 'A relations node's own clauses are covered')", () => {
        // Distinct from the "relation key inside `where`" case above (`where: { user: { password: ... } }`,
        // an EXISTS filter on the PARENT expressed through `where`) and from the "relations node's own
        // ORDER" case below: this is the relations BLOCK's own children-filter — `relations: { user: {
        // where: {...} } }` — the exact shape masked-property-query-guard's spec names verbatim
        // (`relations: { user: { where: { rememberToken: { isNull: false } } } }`). Routed through
        // `assertRelationsBlockSafe`, not `assertWhereClauseSafe`'s relation-key branch.
        const statement = {
            relations: { user: { where: { rememberToken: { isNull: false } } } },
        };
        expect(() => (0, masked_property_query_guard_1.assertNoMaskedPropertyReferences)('OAuthAccessToken', statement)).toThrow(masked_property_query_error_1.MaskedPropertyQueryError);
    });
});
describe('assertNoMaskedPropertyReferences — order', () => {
    it('rejects a masked OrderClause.field', () => {
        const statement = { order: [{ field: 'token', dir: 'asc' }] };
        expect(() => (0, masked_property_query_guard_1.assertNoMaskedPropertyReferences)('OAuthAccessToken', statement)).toThrow(masked_property_query_error_1.MaskedPropertyQueryError);
    });
    it('rejects a dot-path resolving to a relation target masked property', () => {
        const statement = { order: [{ field: 'user.password', dir: 'asc' }] };
        expect(() => (0, masked_property_query_guard_1.assertNoMaskedPropertyReferences)('OAuthAccessToken', statement)).toThrow(masked_property_query_error_1.MaskedPropertyQueryError);
    });
    it("rejects a relations node's own order on a masked column", () => {
        const statement = {
            relations: { user: { order: [{ field: 'password', dir: 'asc' }] } },
        };
        expect(() => (0, masked_property_query_guard_1.assertNoMaskedPropertyReferences)('OAuthAccessToken', statement)).toThrow(masked_property_query_error_1.MaskedPropertyQueryError);
    });
    it('passes an unmasked order field untouched', () => {
        const statement = { order: [{ field: 'name', dir: 'asc' }] };
        expect(() => (0, masked_property_query_guard_1.assertNoMaskedPropertyReferences)('OAuthAccessToken', statement)).not.toThrow();
    });
});
describe('assertNoMaskedPropertyReferences — aggregation', () => {
    it('rejects a masked AggregationBlock.fields[].field', () => {
        const statement = {
            aggregation: { fields: [{ fn: 'max', field: 'token', as: 'stolen' }] },
        };
        expect(() => (0, masked_property_query_guard_1.assertNoMaskedPropertyReferences)('OAuthAccessToken', statement)).toThrow(masked_property_query_error_1.MaskedPropertyQueryError);
    });
    it('rejects a masked groupBy entry', () => {
        const statement = {
            aggregation: { fields: [{ fn: 'count', field: 'id' }], groupBy: ['token'] },
        };
        expect(() => (0, masked_property_query_guard_1.assertNoMaskedPropertyReferences)('OAuthAccessToken', statement)).toThrow(masked_property_query_error_1.MaskedPropertyQueryError);
    });
    it('allows an alias named after a masked property — the alias is never the subject of the check', () => {
        const statement = {
            aggregation: { fields: [{ fn: 'max', field: 'id', as: 'token' }] },
        };
        expect(() => (0, masked_property_query_guard_1.assertNoMaskedPropertyReferences)('OAuthAccessToken', statement)).not.toThrow();
    });
});
describe('assertNoMaskedPropertyReferences — exemption and bounds', () => {
    it('an exemption naming the property allows it', () => {
        const statement = { where: { token: { eq: 'x' } } };
        const exemption = (0, masked_property_exemption_1.unsafeAllowMaskedPropertyQuery)({
            aggregate: 'OAuthAccessToken',
            properties: ['token'],
            reason: 'test',
        });
        expect(() => (0, masked_property_query_guard_1.assertNoMaskedPropertyReferences)('OAuthAccessToken', statement, exemption)).not.toThrow();
    });
    it('an exemption naming a DIFFERENT property does not cover the one used', () => {
        const statement = { where: { token: { eq: 'x' } } };
        const exemption = (0, masked_property_exemption_1.unsafeAllowMaskedPropertyQuery)({
            aggregate: 'OAuthAccessToken',
            properties: ['name'],
            reason: 'unrelated',
        });
        expect(() => (0, masked_property_query_guard_1.assertNoMaskedPropertyReferences)('OAuthAccessToken', statement, exemption)).toThrow(masked_property_query_error_1.MaskedPropertyQueryError);
    });
    it('an exemption naming the property covers it on a relation target too', () => {
        const statement = { where: { user: { password: { eq: 'x' } } } };
        const exemption = (0, masked_property_exemption_1.unsafeAllowMaskedPropertyQuery)({
            aggregate: 'OAuthAccessToken',
            properties: ['password'],
            reason: 'test',
        });
        expect(() => (0, masked_property_query_guard_1.assertNoMaskedPropertyReferences)('OAuthAccessToken', statement, exemption)).not.toThrow();
    });
    it('an exemption scoped to a DIFFERENT aggregate does not unlock the same property name here', () => {
        const statement = { where: { token: { eq: 'x' } } };
        const exemption = (0, masked_property_exemption_1.unsafeAllowMaskedPropertyQuery)({
            aggregate: 'OAuthRefreshToken',
            properties: ['token'],
            reason: 'scoped to the refresh token, not the access token',
        });
        expect(() => (0, masked_property_query_guard_1.assertNoMaskedPropertyReferences)('OAuthAccessToken', statement, exemption)).toThrow(masked_property_query_error_1.MaskedPropertyQueryError);
    });
    it('a forged exemption (object literal cast to the branded type) does not unlock anything', () => {
        const statement = { where: { token: { eq: 'x' } } };
        const forged = {
            aggregate: 'OAuthAccessToken',
            properties: ['token'],
            reason: 'forged',
        };
        expect(() => (0, masked_property_query_guard_1.assertNoMaskedPropertyReferences)('OAuthAccessToken', statement, forged)).toThrow(masked_property_query_error_1.MaskedPropertyQueryError);
    });
    it('an unregistered aggregate short-circuits with no walk (fail-open boundary)', () => {
        const statement = { where: { token: { eq: 'x' } } };
        expect(() => (0, masked_property_query_guard_1.assertNoMaskedPropertyReferences)('SomeUnregisteredAggregate', statement)).not.toThrow();
    });
    it('still catches a masked reference nested WITHIN the depth cap (does not stop checking early)', () => {
        // 5 `and` wrappers around the masked leaf — comfortably inside DEFAULT_MAX_DEPTH (10).
        let where = { token: { eq: 'x' } };
        for (let depth = 0; depth < 5; depth += 1) {
            where = { and: [where] };
        }
        expect(() => (0, masked_property_query_guard_1.assertNoMaskedPropertyReferences)('OAuthAccessToken', { where })).toThrow(masked_property_query_error_1.MaskedPropertyQueryError);
    });
    it('a statement nested far beyond the DSL max depth does not stack-overflow the guard', () => {
        // 5000 `and` wrappers — the DSL validator (a separate seam, not exercised here) would already
        // reject a statement this deep before it ever reaches the guard in production; this test only
        // proves the guard's OWN recursion is capped and never throws a RangeError (stack overflow),
        // regardless of what is buried at the bottom.
        let where = { token: { eq: 'x' } };
        for (let depth = 0; depth < 5000; depth += 1) {
            where = { and: [where] };
        }
        expect(() => (0, masked_property_query_guard_1.assertNoMaskedPropertyReferences)('OAuthAccessToken', { where })).not.toThrow(RangeError);
    });
});
describe('assertNoMaskedPropertyReferences — the masked-type set has ONE source of truth', () => {
    // Data-driven over the registry's exported `MASKED_PROPERTY_TYPES`, so the ENFORCEMENT POINT can
    // never fall behind the declaration: adding a third masked type to that const without teaching
    // the guard about it puts this test red instead of silently leaving the new type queryable.
    it.each([...masked_property_registry_1.MASKED_PROPERTY_TYPES])('rejects a "%s"-typed property referenced from where', (maskedType) => {
        (0, masked_property_registry_1.registerMaskedPropertySchemas)({
            Probe: [
                { name: 'id', type: 'id', nullable: false },
                { name: 'probe', type: maskedType, nullable: true },
            ],
        });
        expect(() => (0, masked_property_query_guard_1.assertNoMaskedPropertyReferences)('Probe', { where: { probe: { eq: 'x' } } })).toThrow(masked_property_query_error_1.MaskedPropertyQueryError);
    });
});
describe('assertNoMaskedPropertyReferences — a malformed statement is left to the DSL validator', () => {
    // The guard runs on the hook seam, which sees the statement BEFORE `QueryDslValidator.validate`
    // — and the REST body is untyped with no ValidationPipe. A shape the DSL would reject must
    // therefore fall THROUGH this guard untouched, so the caller still gets the validator's own
    // path-annotated `QueryDslError` instead of an anonymous TypeError from inside a guard loop.
    it('an aggregation block with no fields array does not throw from the guard', () => {
        const statement = { aggregation: {} };
        expect(() => (0, masked_property_query_guard_1.assertNoMaskedPropertyReferences)('OAuthAccessToken', statement)).not.toThrow();
    });
    it('a non-array order does not throw from the guard', () => {
        const statement = { order: 123 };
        expect(() => (0, masked_property_query_guard_1.assertNoMaskedPropertyReferences)('OAuthAccessToken', statement)).not.toThrow();
    });
    it('a null relation node does not throw from the guard', () => {
        const statement = { relations: { user: null } };
        expect(() => (0, masked_property_query_guard_1.assertNoMaskedPropertyReferences)('OAuthAccessToken', statement)).not.toThrow();
    });
    it('a non-object where does not throw from the guard', () => {
        const statement = { where: 'not-an-object' };
        expect(() => (0, masked_property_query_guard_1.assertNoMaskedPropertyReferences)('OAuthAccessToken', statement)).not.toThrow();
    });
    it('a non-array "and" value does not throw from the guard', () => {
        const statement = { where: { and: { token: { eq: 'x' } } } };
        expect(() => (0, masked_property_query_guard_1.assertNoMaskedPropertyReferences)('OAuthAccessToken', statement)).not.toThrow();
    });
    it('a non-string order field and a non-string groupBy entry do not throw from the guard', () => {
        const statement = {
            order: [{ dir: 'asc' }],
            aggregation: { fields: [{ fn: 'count' }], groupBy: [7] },
        };
        expect(() => (0, masked_property_query_guard_1.assertNoMaskedPropertyReferences)('OAuthAccessToken', statement)).not.toThrow();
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
    const deepParentPath = (segments) => `${Array.from({ length: segments }, () => 'parent').join('.')}.name`;
    it('does not blow the stack on a dot-path far beyond the DSL max depth (order)', () => {
        const statement = {
            order: [{ field: deepParentPath(20000), dir: 'asc' }],
        };
        expect(() => (0, masked_property_query_guard_1.assertNoMaskedPropertyReferences)('SelfReferential', statement)).not.toThrow(RangeError);
    });
    it('does not blow the stack on a dot-path far beyond the DSL max depth (aggregation groupBy)', () => {
        const statement = {
            aggregation: { fields: [{ fn: 'count', field: 'id' }], groupBy: [deepParentPath(20000)] },
        };
        expect(() => (0, masked_property_query_guard_1.assertNoMaskedPropertyReferences)('SelfReferential', statement)).not.toThrow(RangeError);
    });
    it('still rejects a masked property reached through a dot-path INSIDE the cap', () => {
        const statement = {
            order: [{ field: 'parent.parent.secretField', dir: 'asc' }],
        };
        expect(() => (0, masked_property_query_guard_1.assertNoMaskedPropertyReferences)('SelfReferential', statement)).toThrow(masked_property_query_error_1.MaskedPropertyQueryError);
    });
    it('still rejects a masked property at the very edge of the cap', () => {
        // DEFAULT_MAX_DEPTH hops of `parent`, then the masked leaf — the last path still checked.
        const path = `${Array.from({ length: query_dsl_1.DEFAULT_MAX_DEPTH }, () => 'parent').join('.')}.secretField`;
        const statement = { order: [{ field: path, dir: 'asc' }] };
        expect(() => (0, masked_property_query_guard_1.assertNoMaskedPropertyReferences)('SelfReferential', statement)).toThrow(masked_property_query_error_1.MaskedPropertyQueryError);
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
        const splitSpy = jest.spyOn(String.prototype, 'split');
        try {
            const statement = {
                order: [{ field: deepParentPath(20000), dir: 'asc' }],
            };
            (0, masked_property_query_guard_1.assertNoMaskedPropertyReferences)('SelfReferential', statement);
            expect(splitSpy).not.toHaveBeenCalled();
        }
        finally {
            splitSpy.mockRestore();
        }
    });
});
//# sourceMappingURL=masked-property-query.guard.spec.js.map