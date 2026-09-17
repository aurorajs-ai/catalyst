## Purpose

Defines the platform's ability to turn a document definition into a PDF: the single port every bounded
context depends on, the fact that exactly one rendering implementation is bound per project and is chosen by
code rather than by configuration, the isolation that keeps the rendering library out of every consumer's
module graph, and the constraint the deployment imposes on what an implementation may be.

## ADDED Requirements

### Requirement: The platform exposes one rendering port and no engine name

The platform SHALL expose a single abstract rendering port that accepts a document definition and returns
the rendered PDF as a binary buffer, and every consumer SHALL depend on that port. No bounded context SHALL
import, name, or type against a rendering library.

The port is the seam that makes the engine replaceable: swapping the implementation must not touch a single
consumer. Complying with HR-PORTS-001, the port carries nothing coupled to any bounded context — it speaks
document structure, never invoices.

#### Scenario: A consumer renders without naming an engine

- **WHEN** a bounded context needs a PDF
- **THEN** it injects the port, hands it a document definition, and receives a buffer, with no rendering library appearing in its imports, its types, or its own dependencies

#### Scenario: The engine is replaced without touching a consumer

- **WHEN** the bound implementation is replaced by a different one satisfying the same port
- **THEN** no consumer source file changes, because no consumer ever named the previous one

### Requirement: Exactly one implementation is bound per project, and binding it is a code decision

The project SHALL bind exactly one concrete implementation of the rendering port, at a single composition
point, with a fixed binding. The choice SHALL NOT be read from an environment variable or any other runtime
switch.

This mirrors the provider composition the platform already applies to its storage and mail providers: a
change of engine is a diff a reviewer reads, not a flag somebody flips between deploys.

#### Scenario: The bound implementation is visible in one place

- **WHEN** a reader asks which engine this deployment renders with
- **THEN** exactly one file answers it, and that file names the implementation directly with no branch, no ternary and no environment read

#### Scenario: A runtime switch is refused

- **WHEN** a change proposes selecting the rendering implementation from configuration at boot
- **THEN** it is refused, because the selection is a per-project code decision and a configuration switch would change what a deployment depends on with no diff and no review

### Requirement: The rendering library is unreachable through the port's public surface

Importing the rendering port's public surface, or the composition point that binds it, SHALL NOT load the
rendering library into the module graph unless the library-bearing implementation is the one bound.

A barrel executes in full at import time, so one stray re-export is enough to pull a third-party dependency
into every consumer's boot graph. The property is guarded by a test that makes the library throw on require
and then asserts the port's barrel still imports cleanly.

#### Scenario: Importing the port does not load the engine

- **WHEN** the rendering library is made to throw the instant it is required, and the port's public barrel is imported
- **THEN** the import succeeds, proving no path from the port's public surface reaches the library

#### Scenario: The isolation guard is proven to be able to fail

- **WHEN** the isolation test is added
- **THEN** the offending import is temporarily reintroduced and the test is observed to fail before being reverted, because a guard nobody has seen fail proves nothing

### Requirement: A rendering implementation runs with no native binary and no browser

A bound rendering implementation SHALL run on the target host using only the JavaScript runtime the
application already needs. It SHALL NOT require a browser, a native binary, or a post-install download step.

This is a deployment constraint, not a preference. The backend is deployed by copying the build and the
workspace files to a shared host and installing production dependencies THERE, over a shell, with no
container image anywhere in the pipeline and no root on the target. An implementation that downloads a
browser at install time fails on that host, and fails during the deploy rather than during a test.

#### Scenario: An engine requiring a browser is refused

- **WHEN** an implementation is proposed that drives a headless browser or downloads one on install
- **THEN** it is refused for this deployment, because the install step runs unattended on a host with no root and no system libraries for a browser

#### Scenario: Installing production dependencies on the target host succeeds

- **WHEN** production dependencies are installed on the target host after a deploy
- **THEN** the install completes with no download of a browser or other native artifact attributable to rendering

### Requirement: Document assets ship with the build

Images and fonts a rendered document needs SHALL travel with the build artifact and SHALL be resolved at
runtime relative to the running code, with no deployment step and no configuration added for them.

#### Scenario: An asset is present in the deployed artifact

- **WHEN** the backend is built and deployed
- **THEN** the document assets are present beside the compiled code and the renderer resolves them without any path supplied by configuration

#### Scenario: A missing asset fails loudly

- **WHEN** a document asks for an asset that is absent from the artifact
- **THEN** the render fails with an error naming the missing asset, rather than producing a document with a blank space where it should have been
