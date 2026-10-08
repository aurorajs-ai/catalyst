## ADDED Requirements

### Requirement: The SAP client fetches OData collections with filter, ordering, selection and paging

The SAP client SHALL fetch an OData collection (not a single entity by key) from a collection spec `{ service, entitySet, filter?, orderBy?, select?, expand?, top?, skip? }` and return the array of raw records. An option that the spec does not carry MUST NOT appear in the request, so no `$skip` is sent unless `skip` is given. The query option names MUST reach SAP unencoded (`$filter`, `$orderby`, `$select`, `$top`, `$skip`, `$expand`) and each option value MUST be percent-encoded. The client MUST reuse, for collections, the same authentication, single 401 credential refresh, 429 backoff and global concurrency throttle as the fetch by key. Single-entity fetch by key is unchanged.

#### Scenario: A collection request carries filter, ordering and selection

- **WHEN** the client fetches a collection with `filter`, `orderBy: ['LastChangeDate', 'LastChangeTime', 'BusinessPartner']`, `select`, `top: 500` and no `skip`
- **THEN** the request URL contains `$filter`, `$orderby=LastChangeDate,LastChangeTime,BusinessPartner`, `$select` and `$top=500`
- **AND** it contains no `$skip`
- **AND** the `$` of every option name is not percent-encoded

#### Scenario: Filter values are percent-encoded

- **WHEN** the collection spec carries a filter containing spaces, quotes or parentheses
- **THEN** the filter value in the request URL is percent-encoded and SAP receives it intact

#### Scenario: A collection response is returned as an array of records

- **WHEN** SAP answers a collection request with an OData V2 envelope (`d.results`) or a V4 envelope (`value`)
- **THEN** the client returns the record array
- **AND** any other body fails the request with an error, instead of reading as an empty page

#### Scenario: A collection request shares the throttle and the 429 backoff

- **WHEN** SAP answers a collection request with HTTP 429
- **THEN** the client retries with the configured backoff, and the request counts against the global concurrency limit
