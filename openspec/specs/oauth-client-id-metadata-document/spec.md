# oauth-client-id-metadata-document Specification

## Purpose
Identifies a public OAuth client by its Client ID Metadata Document URL at the authorization endpoint, for
clients an administrator has registered, without dynamic client registration.

## Requirements

### Requirement: A CIMD client is a pre-registered public application

A `client_id` that is an `https` URL with a path SHALL be treated as a CIMD client. It SHALL resolve only to an
`OAuthApplication` whose `code` equals that URL exactly and that declares `tokenEndpointAuthMethod = NONE`,
with an active `AUTHORIZATION_CODE` client. The system SHALL NOT create any application or client on its own;
an unregistered CIMD URL SHALL be rejected with HTTP 400 without redirecting, and the rejection SHALL be logged
with the presented `client_id`.

#### Scenario: Registered CIMD client resolves
- **GIVEN** an application with `code = "https://client.example/metadata.json"`, method `NONE`, and an active `AUTHORIZATION_CODE` client whose `redirect` is `https://client.example/callback`
- **WHEN** an otherwise valid authorize request carries that `client_id`
- **THEN** the request proceeds to the CIMD document checks

#### Scenario: Unregistered CIMD URL
- **WHEN** an authorize request carries `client_id=https://client.example/unregistered.json`
- **THEN** the response is HTTP 400, not a redirect, no document is fetched and no application row is created
- **AND** the log records the rejected `client_id`

#### Scenario: Registered URL declaring a secret method
- **GIVEN** an application whose `code` is a CIMD URL but that declares `CLIENT_SECRET_BASIC`
- **WHEN** an authorize request carries that `client_id`
- **THEN** the response is HTTP 400 without redirecting

### Requirement: Only allow-listed hosts are fetched

Before fetching a CIMD document, the system SHALL check that the host of the `client_id` URL is in the
configured allow-list; a host outside it SHALL be rejected with HTTP 400 without redirecting and without any
outbound request. The fetch SHALL use `https` only, follow no redirect, time out within 5 seconds and accept at
most 5 KB; any failure SHALL be an HTTP 400 without redirecting.

#### Scenario: Host outside the allow-list
- **GIVEN** the allow-list `client.example` and a registered application whose `code` is `https://evil.example/meta`
- **WHEN** an authorize request carries that `client_id`
- **THEN** the response is HTTP 400 and no outbound request is made

#### Scenario: Document fetch fails
- **WHEN** the document host answers HTTP 500, a redirect, a body over 5 KB, or no answer within 5 seconds
- **THEN** the authorize request is rejected with HTTP 400 without redirecting and no code is issued

### Requirement: The document must name itself and list the presented redirect

The fetched document SHALL be JSON whose `client_id` equals the request's `client_id` exactly and whose
`redirect_uris` contains the presented `redirect_uri` exactly. Either mismatch SHALL be rejected with HTTP 400
without redirecting. These checks are added to, and never replace, the match against the registered
`OAuthClient.redirect`.

#### Scenario: client_id mismatch
- **WHEN** the document at `https://client.example/metadata.json` declares `client_id: "https://client.example/other.json"`
- **THEN** the authorize request is rejected with HTTP 400 without redirecting

#### Scenario: Redirect not listed in the document
- **GIVEN** the registered `OAuthClient.redirect` equals the presented `redirect_uri`
- **WHEN** the document's `redirect_uris` does not contain it
- **THEN** the authorize request is rejected with HTTP 400 without redirecting

#### Scenario: Self-asserted name is never trusted
- **WHEN** the document declares `client_name: "Aurora Official"`
- **THEN** no response, redirect or sign-in screen shows that name
