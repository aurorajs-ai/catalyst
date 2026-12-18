# Spec Delta

## MODIFIED Requirements

### Requirement: Mailer uses the MJML template adapter wrapping Handlebars

The backend mailer SHALL configure its template engine with the hand-written `MjmlHandlebarsAdapter` in
`@aurora/modules/mailer/`, which fills the template with Handlebars and then compiles the result with MJML, so that
templates are authored as MJML with Handlebars data injection and compiled to responsive HTML. The adapter MUST be
constructed as `new MjmlHandlebarsAdapter(<helpers>, <config>)`, where `<helpers>` is the Handlebars helper map and
`<config>` is a `TemplateAdapterConfig`. The mailer MUST NOT use the built-in `MjmlAdapter` of
`@nestjs-modules/mailer`: in version 4.0.0 its module loads the Pug and EJS adapters at load time, and those engines
are optional peers that the backend does not install. The mailer MUST NOT use a standalone `HandlebarsAdapter` as its
template adapter. This change touches `@aurora/modules/mailer/` and COMPLIES with HR-PORTS-001 (no `@aurora → app`
dependency is introduced).

#### Scenario: Adapter is an MjmlAdapter wrapping Handlebars when the mailer is enabled

- **WHEN** `MAILER_ENABLED` is `'true'` and `MailerCLientModule.forRootAsync()` builds the MailerModule template configuration
- **THEN** the configured template adapter is an instance of `MjmlHandlebarsAdapter`
- **AND** a Handlebars MJML template rendered through it produces HTML compiled by MJML

#### Scenario: Standalone HandlebarsAdapter is not used as the template adapter

- **WHEN** the mailer template configuration is inspected
- **THEN** the template adapter is not a bare `HandlebarsAdapter` instance

### Requirement: CSS inlining is delegated to MJML

The mailer template adapter SHALL be configured with `inlineCssEnabled: false` so that CSS inlining is
performed by MJML's compiler alone and not duplicated by the wrapped engine's CSS inliner.

#### Scenario: Adapter config disables the wrapped-engine CSS inliner

- **WHEN** `MailerCLientModule.forRootAsync()` constructs the `MjmlHandlebarsAdapter`
- **THEN** the adapter `config` argument sets `inlineCssEnabled` to `false`

### Requirement: The custom i18n `t` helper is preserved

The mailer SHALL register the custom i18n helper `t` (backed by `nestjs-i18n`'s `I18nService` via
`customI18nHelper`) so that templates can resolve translation keys with `{{t '<key>'}}`. The helper MUST
be passed in the Handlebars helper map, the first argument of the `MjmlHandlebarsAdapter` constructor, under the
name `t`. Removing or failing to register `t` is a defect.

#### Scenario: `t` helper is registered on the wrapped engine

- **WHEN** the mailer is enabled and the template adapter is constructed
- **THEN** a helper named `t` is registered for the wrapped Handlebars engine
- **AND** `t` is a callable function that delegates to `I18nService.t` with the resolved language and args

#### Scenario: A template using `{{t}}` resolves against i18n

- **WHEN** a template references `{{t 'a.translation.key'}}` and the mailer renders it
- **THEN** the rendered output contains the translation returned by `I18nService.t` for the active language

### Requirement: `mjml` is a direct backend dependency

The backend SHALL declare `mjml` (version `^5.3.0` or compatible) as a direct dependency in
`backend/package.json`, because the `MjmlHandlebarsAdapter` imports the `mjml` package at runtime and it is not
otherwise installed.

#### Scenario: package.json declares mjml

- **WHEN** `backend/package.json` dependencies are inspected
- **THEN** `mjml` is present with a version range satisfying `^5.3.0`
