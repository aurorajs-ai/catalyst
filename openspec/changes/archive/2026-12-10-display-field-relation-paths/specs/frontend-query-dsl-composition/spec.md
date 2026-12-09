# Spec Delta

## ADDED Requirements

### Requirement: `useAsyncSearchList` sends an optional relations node on every page

`useAsyncSearchList` SHALL accept an optional `relations` node in its configuration, with the same DSL shape `useGraphqlPaginate` accepts, and SHALL send it in the query of every search and every load-more request. When `relations` is not configured, the query SHALL be exactly the one sent today.

#### Scenario: Search sends the relations

- **WHEN** the list is configured with `relations: { tenant: true }` and `onSearch('acme')` fires
- **THEN** the paginate query carries `relations: { tenant: true }` together with the search `where`, `offset: 0`, `limit` and `order`

#### Scenario: Load more sends the relations

- **WHEN** the same list then runs `onLoadMore()`
- **THEN** the paginate query of the next page carries `relations: { tenant: true }` together with the new `offset`

#### Scenario: No relations configured leaves the query unchanged

- **WHEN** the list is configured without `relations` and runs a search and a load more
- **THEN** neither query carries a `relations` key, and both are equal to the queries sent before this option existed
