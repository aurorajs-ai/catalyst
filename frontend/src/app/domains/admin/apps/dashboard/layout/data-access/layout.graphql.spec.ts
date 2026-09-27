/**
 * Schema-aware contract test for the dashboard layout GraphQL documents.
 *
 * WHY THIS TEST EXISTS
 * --------------------
 * The rest of the frontend suite mocks Apollo, so it is blind to contract drift between the
 * hand-written documents in `layout.graphql.ts` and the real backend schema. A previous bug
 * shipped exactly that drift: the documents called `dashboardMyLayout` /
 * `dashboardSaveMyLayout` while the backend exposes `dashboardMyLayoutLayout` /
 * `dashboardSaveMyLayoutLayout`, the save mutation sub-selected an object from a `Boolean!`
 * return, and a swallowing `catchError` hid all of it. Mocked-Apollo tests pass regardless.
 *
 * APPROACH
 * --------
 * We validate each document with graphql's `validate()` against an executable schema built
 * from the SAME SDL the backend hand-maintains in
 * `backend/src/@api/dashboard/layout/graphql/dashboard-layout.graphql`. `validate()` is the
 * compiler's own check: it fails if an operation name does not exist on the root type, if a
 * scalar field is sub-selected (the `Boolean!` mutation), if a non-existent field is queried,
 * or if a required variable type is wrong. That is precisely the class of bug we need to catch.
 *
 * The contract SDL below is embedded (not read from disk) so the test runs in the browser
 * runner without filesystem access and never depends on a relative path that escapes the
 * frontend project root. It is a verbatim mirror of the backend's two endpoints + their
 * input/output types; the `@backend-contract-source` marker documents the file to re-check
 * after any backend regen. The `SCHEMA-DRIFT GUARD` test at the bottom asserts the invariants
 * a future edit must not silently break (operation names, save return = scalar Boolean).
 *
 * @backend-contract-source backend/src/@api/dashboard/layout/graphql/dashboard-layout.graphql
 */
import { buildSchema, parse, validate, type GraphQLSchema } from 'graphql';
import { describe, expect, it } from 'vitest';
import { myLayoutQuery, saveMyLayoutMutation } from './layout.graphql';

/**
 * Executable mirror of the backend dashboard-layout schema (the two personal endpoints only).
 * Custom scalars and cross-BC types are declared minimally so `buildSchema` resolves; the
 * field names + the operation signatures match the backend SDL verbatim.
 */
const CONTRACT_SDL = /* GraphQL */ `
  scalar GraphQLString
  scalar GraphQLInt
  scalar GraphQLISODateTime
  scalar JSON

  type IamAccount {
    id: ID!
  }

  type IamRole {
    id: ID!
  }

  type DashboardLayoutItem {
    id: ID!
    rowId: GraphQLInt!
    layoutId: ID!
    widgetId: GraphQLString!
    x: GraphQLInt!
    y: GraphQLInt!
    cols: GraphQLInt!
    rows: GraphQLInt!
    sort: GraphQLInt
    config: JSON
    createdAt: GraphQLISODateTime
    updatedAt: GraphQLISODateTime
    deletedAt: GraphQLISODateTime
  }

  type DashboardLayout {
    id: ID!
    rowId: GraphQLInt!
    accountId: ID
    account: IamAccount
    roleId: ID
    role: IamRole
    name: GraphQLString
    items: [DashboardLayoutItem]
    createdAt: GraphQLISODateTime
    updatedAt: GraphQLISODateTime
    deletedAt: GraphQLISODateTime
  }

  input DashboardSaveMyLayoutItemInput {
    id: ID
    widgetId: GraphQLString!
    x: GraphQLInt!
    y: GraphQLInt!
    cols: GraphQLInt!
    rows: GraphQLInt!
    sort: GraphQLInt
    config: JSON
  }

  input DashboardSaveMyLayoutInput {
    id: ID
    name: GraphQLString
    items: [DashboardSaveMyLayoutItemInput!]!
  }

  type Query {
    dashboardMyLayoutLayout: DashboardLayout
  }

  type Mutation {
    dashboardSaveMyLayoutLayout(payload: DashboardSaveMyLayoutInput!): Boolean!
  }
`;

describe('dashboard layout GraphQL documents — schema-aware contract', () => {
  let schema: GraphQLSchema;

  beforeAll(() => {
    schema = buildSchema(CONTRACT_SDL);
  });

  it('myLayoutQuery validates against the backend schema (operation + fields exist)', () => {
    const errors = validate(schema, parse(myLayoutQuery.loc!.source.body));
    expect(errors).toEqual([]);
  });

  it('saveMyLayoutMutation validates against the backend schema (Boolean return, no subselection)', () => {
    const errors = validate(schema, parse(saveMyLayoutMutation.loc!.source.body));
    expect(errors).toEqual([]);
  });

  // ── SCHEMA-DRIFT GUARD ────────────────────────────────────────────────────────
  // These assert the specific invariants the previous bug violated. They fail loudly if a
  // future edit re-introduces the wrong operation name or re-adds an object subselection on
  // the scalar Boolean mutation — independently of the broad validate() checks above.

  it('queries the suffixed operation name dashboardMyLayoutLayout (not dashboardMyLayout)', () => {
    const body = myLayoutQuery.loc!.source.body;
    expect(body).toContain('dashboardMyLayoutLayout');
    expect(body).not.toMatch(/dashboardMyLayout\b(?!Layout)/);
  });

  // Task 2.1 (RED → GREEN): each item's opaque per-instance `config` (design D1/D2) must be
  // fetched so the page can pass it to the mounted widget. A previous drift class (this file's
  // own header) shows contract mismatches are invisible to the mocked-Apollo suite — this guards
  // the SELECTION itself, not just that the field exists on the schema.
  it('selects config on each layout item (per-instance widget configuration, design D1)', () => {
    const body = myLayoutQuery.loc!.source.body;
    const itemsSelection = body.slice(
      body.indexOf('items {'),
      body.indexOf('}', body.indexOf('items {')),
    );
    expect(itemsSelection).toContain('config');
  });

  it('mutates the suffixed operation name dashboardSaveMyLayoutLayout with no object subselection', () => {
    const body = saveMyLayoutMutation.loc!.source.body;
    expect(body).toContain('dashboardSaveMyLayoutLayout');
    expect(body).not.toMatch(/dashboardSaveMyLayout\b(?!Layout)/);
    // A Boolean return must NOT be sub-selected: reject a `{ ... }` block on the mutation field.
    expect(body).not.toMatch(/dashboardSaveMyLayoutLayout\s*\([^)]*\)\s*\{/);
  });
});
