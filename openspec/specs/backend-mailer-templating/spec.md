## Purpose

This capability defines how the backend mailer renders transactional email templates: MJML markup
compiled through the hand-written `MjmlHandlebarsAdapter`, using Handlebars only as the wrapped data-injection engine,
compiled to HTML by the `mrml` engine, with no CSS inliner after it. It exists to replace a standalone
Handlebars template pipeline — which pulled in the abandoned, security-deprecated `handlebars-helpers`
package for a rarely-used generic helper set — with a smaller, purpose-built pipeline that keeps the
project's single custom i18n helper (`t`) and adds only the `mrml` dependency the adapter actually
requires. The scope covers the adapter wiring in `@aurora/modules/mailer/`, the removal of the legacy
dependency, and the presence of a base layout plus sample template so the pipeline is demonstrably
exercised, while leaving the mailer's default-disabled boot behavior untouched.

## Requirements

### Requirement: Mailer uses the MJML template adapter wrapping Handlebars

The backend mailer SHALL configure its template engine with the hand-written `MjmlHandlebarsAdapter` in
`@aurora/modules/mailer/`, which fills the template with Handlebars and then compiles the result with `mrml`, so that
templates are authored as MJML with Handlebars data injection and compiled to responsive HTML. This change touches
`@aurora/modules/mailer/` and COMPLIES with HR-PORTS-001 (no `@aurora → app` dependency is introduced).

#### Scenario: Adapter is an MjmlAdapter wrapping Handlebars when the mailer is enabled

- **WHEN** `MAILER_ENABLED` is `'true'` and `MailerCLientModule.forRootAsync()` builds the MailerModule template configuration
- **THEN** the configured template adapter is an instance of `MjmlHandlebarsAdapter`
- **AND** a Handlebars MJML template rendered through it produces HTML

#### Scenario: A template with an MJML syntax error is not sent

- **WHEN** the adapter compiles a template that `mrml` cannot parse
- **THEN** it passes an error that names the template to the callback of the mailer

### Requirement: The adapter is constructed with a helper map and a config

The mailer SHALL construct the adapter as `new MjmlHandlebarsAdapter(<helpers>, <config>)`, where `<helpers>` is the
Handlebars helper map and `<config>` is a `TemplateAdapterConfig`.

#### Scenario: Adapter constructor receives helpers and config

- **WHEN** `MailerCLientModule.forRootAsync()` constructs the template adapter
- **THEN** it calls `new MjmlHandlebarsAdapter(<helpers>, <config>)` with the Handlebars helper map first and a `TemplateAdapterConfig` second

### Requirement: Built-in MjmlAdapter and standalone HandlebarsAdapter are not used

The mailer MUST NOT use the built-in `MjmlAdapter` of `@nestjs-modules/mailer`: in version 4.0.0 its module loads the
Pug and EJS adapters at load time, and those engines are optional peers that the backend does not install. The mailer
MUST NOT use a standalone `HandlebarsAdapter` as its template adapter.

#### Scenario: Built-in MjmlAdapter is not used

- **WHEN** the mailer template configuration is inspected
- **THEN** the template adapter is not an instance of the `MjmlAdapter` of `@nestjs-modules/mailer`

#### Scenario: Standalone HandlebarsAdapter is not used as the template adapter

- **WHEN** the mailer template configuration is inspected
- **THEN** the template adapter is not a bare `HandlebarsAdapter` instance

### Requirement: No CSS inliner runs after MJML

The mailer template adapter SHALL be configured with `inlineCssEnabled: false`: the MJML engine writes the styles of
its tags as inline attributes. A template MUST NOT use `<mj-style inline="inline">` or `<mj-html-attributes>`, because
`mrml` does not support them.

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

### Requirement: The abandoned `handlebars-helpers` dependency is removed

The backend SHALL NOT depend on the `handlebars-helpers` package. It MUST be absent from
`backend/package.json` dependencies, and `mailer-client.module.ts` MUST NOT import it nor spread
`...handlebarsHelpers()` into the adapter. The ~180 generic helpers it provided are not registered; any
helper a future template needs MUST be registered explicitly through the adapter's
`others.handlebar.helper` map.

#### Scenario: package.json has no handlebars-helpers dependency

- **WHEN** `backend/package.json` dependencies are inspected
- **THEN** `handlebars-helpers` is not present in any dependency section

#### Scenario: mailer module does not import handlebars-helpers

- **WHEN** `mailer-client.module.ts` is inspected
- **THEN** it contains no `import` of `handlebars-helpers`
- **AND** it contains no `...handlebarsHelpers()` spread

### Requirement: `mrml` is a direct backend dependency

The backend SHALL declare `mrml` as a direct dependency in `backend/package.json`, because the `MjmlHandlebarsAdapter`
imports it at runtime. The backend MUST NOT depend on the `mjml` package: its dependencies carry high vulnerabilities
that have no fix in the versions it accepts.

#### Scenario: package.json declares mrml and not mjml

- **WHEN** `backend/package.json` dependencies are inspected
- **THEN** `mrml` is present
- **AND** `mjml` is absent

### Requirement: A base MJML layout and a sample template exist

The backend SHALL provide at least one base MJML layout and one sample MJML template under
`backend/src/assets/email/templates/`, so the configured adapter has valid MJML to compile and the `t`
i18n helper is demonstrably exercised.

#### Scenario: Templates directory contains valid MJML

- **WHEN** `backend/src/assets/email/templates/` is inspected
- **THEN** it contains at least one base layout and one sample `.mjml` template
- **AND** the sample template references the `{{t ...}}` i18n helper

### Requirement: Default-disabled boot behavior is unchanged

The mailer SHALL continue to boot disabled by default. When `MAILER_ENABLED` is not `'true'`,
`MailerCLientModule.forRootAsync()` MUST return a bare module with no mailer or i18n imports, exactly as
before this change.

#### Scenario: Mailer is disabled by default

- **WHEN** `MAILER_ENABLED` is not `'true'` and `MailerCLientModule.forRootAsync()` is called
- **THEN** the returned dynamic module has no `imports` (no MailerModule, no I18nModule)
