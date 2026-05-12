# Aurora Framework

This file provides guidance to Claude Code (claude.ai/code) when working with code in this
repository.

## Project Overview

Aurora App is a pnpm monorepo containing a full-stack application built with the Aurora
meta-framework. Aurora generates both backend (NestJS) and frontend (Angular) code from YAML schema
definitions.

## Monorepo Structure

```
aurora-app/
├── backend/          # NestJS 11 API
├── frontend/         # Angular 21 admin panel
├── .claude/          # Root shared skills, agents, commands, output styles
│   ├── skills/       # Coding standards - READ BEFORE WRITING CODE
│   ├── agents/       # Agent configurations (catalyst-schema-manager)
│   ├── commands/     # Slash commands (create-schema, create-skill)
│   └── output-styles/
├── .husky/           # Git hooks (commitlint)
├── package.json      # Root workspace scripts and shared devDependencies
├── pnpm-workspace.yaml # Workspace definition
├── .npmrc            # pnpm config (shamefully-hoist, auto-install-peers)
├── .prettierrc       # Shared Prettier config
├── commitlint.config.js # Shared commitlint config
├── .env              # Root environment variables (NEVER commit)
└── .gitignore        # Root gitignore
```

This is a **single git repository**. Each project has its own CLAUDE.md with project-specific
instructions.

## Work Environment

| Backend dir | Frontend dir | Start command |
| ----------- | ------------ | ------------- |
| `backend/`  | `frontend/`  | `pnpm dev`    |

## Before Working in Any Project

ALWAYS read the CLAUDE.md of the target project directory before modifying its code:

- Working in `backend/` → Read `backend/CLAUDE.md`
- Working in `frontend/` → Read `frontend/CLAUDE.md`

## Technology Stack

| Layer    | Stack                                                              |
| -------- | ------------------------------------------------------------------ |
| Backend  | NestJS 11, Sequelize, PostgreSQL, GraphQL + REST, Jest, Supertest  |
| Frontend | Angular 19, Material 19, Tailwind 3, Apollo GraphQL, Fuse template |
| Shared   | TypeScript, Prettier, Conventional Commits                         |
| Tooling  | pnpm workspaces, Husky, Commitlint                                 |
| Infra    | IONOS hosting, Plesk, SOPS for secrets                             |

## Common Commands

```bash
# Standard environment
pnpm dev               # Start standard backend + frontend
pnpm back:dev          # Start standard backend in watch mode
pnpm front:dev         # Start frontend on localhost:4200

# Testing
pnpm back:test         # Backend unit tests
pnpm back:test:e2e     # Backend e2e tests
pnpm front:test        # Frontend tests

# Code quality
pnpm back:lint         # Lint backend
pnpm format            # Format all projects with Prettier

# Build
pnpm front:build       # Build frontend for production

# Dependencies
pnpm install                               # Install all workspace dependencies
pnpm --filter aurora-back add <pkg>        # Add dep to backend
pnpm --filter aurora-front add <pkg>       # Add dep to frontend
```

## Development Modes

This project operates in two mutually exclusive modes. The user declares the mode at the start of
each session. Switch with the `/catalyst-dev-mode` command:

```
/catalyst-dev-mode framework    # Switch to Framework mode
/catalyst-dev-mode solution     # Switch to Solution mode
/catalyst-dev-mode              # Show current mode
```

The current mode is visible in the Claude Code status line.

### Framework Mode

Building reusable tools, patterns, and architecture for developers + AI to consume later.

- **Mindset**: "Who else might need this?" — generalize, extract, document.
- Plan and prepare code for future uses even if not needed right now (unless cost is high).
- Extract composables, shared components, and utilities to `@aurora/`.
- Create and update skills to document patterns.
- Write code that is easy for AI to read, understand, and reuse.
- Prioritize clarity and reusability over speed.

### Solution Mode

Implementing concrete requirements using the existing architecture.

- **Mindset**: "What's the shortest path?" — consume, don't build.
- Use existing tools, composables, and components from `@aurora/`.
- Stay within the established architecture. Only add new architecture if imperatively required.
- Optimize for delivering the requirement, not for future flexibility.
- Follow the patterns documented in skills — don't invent new ones.
- **Solution mode assumes the CLI does NOT cover the request.** Never propose `aurora-catalyst-cli`
  or generator changes; never flag `@aurora-catalyst-generated` headers as blockers — edit those
  files directly. Switch to `/catalyst-dev-mode framework` if the task actually belongs in the
  generator.

## Rules

- **IMPORTANT!!** When completing a workflow, provide a summary table with two columns: Skills Used
  and Role Performed.
- **Read skills before coding**: Each project's `.claude/skills/` contains mandatory coding
  standards. Detect context from the task, read the relevant SKILL.md files, then write code.
- **Never build after changes**: Don't run build commands unless explicitly asked.
- **Workflow summary**: When completing a workflow, provide a summary table with two columns: Skills
  Used and Role Performed.
- **Stop after questions**: When asking the user something, STOP and wait. Never continue or assume
  answers.
- **Verify before agreeing**: Don't accept claims without checking code/docs first. Say "dejame
  verificar" and investigate.
- **Correct with evidence**: If user is wrong, explain WHY with evidence. If you were wrong,
  acknowledge with proof.
- **Propose alternatives**: Always propose alternatives with tradeoffs when relevant.
- **Verify claims**: Verify technical claims before stating them. If unsure, investigate first.
- **Prettier is mandatory**: Run Prettier after any file edit (see
  `.claude/skills/prettier/SKILL.md`).
- **Conventional commits**: All commit messages follow conventional commits spec.
- **Never use**: cat/grep/find/sed/ls. Use bat/rg/fd/sd/eza instead. Install via brew if missing.

## How to Use Skills

Each project has its own `.claude/skills/` directory with coding standards. Mandatory workflow:

1. **Detect context**: Identify which skills apply based on the user request and files involved
2. **Read the SKILL.md**: Read each relevant skill file completely before writing code
3. **Read reference files**: If the skill links to reference files, read the relevant ones
4. **Write code**: Only after reading skills, applying ALL patterns from them
5. **Multiple skills stack**: e.g., aurora-criteria + typescript + prettier all apply simultaneously

CRITICAL: Skipping steps 2-3 leads to violations of documented rules. The skills contain CRITICAL
sections that MUST be followed — they are not optional guidelines.

## Working Across Projects

When a task spans both backend and frontend (within the SAME environment):

1. Read BOTH project CLAUDE.md files
2. Schema changes start in `cliter/*.aurora.yaml` files (present in both projects)
3. Backend changes typically come first (API), then frontend (UI)
4. Use `pnpm --filter <project-name>` to run commands in a specific workspace

## Aurora YAML Schemas

Files in `cliter/` (in both projects) define entity schemas used for code generation. These are the
source of truth for the domain model. Use the `catalyst-schema` skill when editing them.

## Bounded Context Documentation

Before working on any bounded context, check if `cliter/[bounded-context]/CONTEXT.md` exists and
read it to understand the business domain, modules, and rules. This file contains business logic
documentation specific to each installed bounded context.

## Business rules

Each bounded context maintains its business rules at
`cliter/<bounded-context>/business-rules/<aggregate>.md`, alongside its `CONTEXT.md` and YAML
schemas. The catalog is consulted (by Claude and by humans) to:

- Answer questions about why the system behaves a given way (e.g., a customer asks why a position
  transitioned to PENDING).
- Detect contradictions when proposing new changes (the conflict detection injected by
  `openspec/config.yaml` runs during `/opsx:propose`).
- Document invariants discovered during implementation (post-hoc memory).

Rules are added or updated either via `/business-rules:promote` (auto-extracted from a completed
OpenSpec change after `/opsx:archive`) or via `/business-rules:document <bc>/<aggregate>` (manual,
retroactive). Rules are NOT a precondition for code changes — code is the executable truth, the
catalog is complementary memory.

Code MAY optionally cite rules with `@rule BR-<BOUNDED-CONTEXT>-<AGGREGATE>-<NNN>` in JSDoc when the
citation aids future readers. Citations are encouraged but not enforced; orphan citations and zombie
rules are reported by `/business-rules:audit` without failing builds.

Rule content is written in **Spanish**; identifiers, YAML keys, file names, JSON keys and code-side
citations are in **English**. Keywords are deliberately bilingual. **The mix is intentional; do NOT
"harmonize" it.** See `docs/business-rules/README.md` for global conventions and
`cliter/business-rules-index.json` for the consolidated index.

After `/opsx:archive` for any change whose `proposal.md` declared rule actions in its "Business
rules affected" section, run `/business-rules:promote` to crystallize the changes into the catalog.

## Skills (Auto-invoke based on context)

Project skills live in `.claude/skills/`, `frontend/.claude/skills/`, and `backend/.claude/skills/`.
The navigable catalog with triggers, descriptions, and categories is at:

**`.claude/skills/REGISTRY.md`** — source of truth for the skill index.

### How to use the skills

1. Detect context in the request (files, domain, type of task).
2. Consult `REGISTRY.md` to locate the applicable skills.
3. Read each relevant `SKILL.md` BEFORE writing code.
4. Multiple skills may apply at once — read them all and combine their rules.

### Sync rule (MANDATORY)

After **creating, editing, deleting, or renaming** any skill, invoke the
[`catalyst-update-skill-registry`](.claude/skills/catalyst-update-skill-registry/SKILL.md) skill —
it encapsulates the full regeneration procedure for `REGISTRY.md` (scan, classify, detect
duplicates, format).

`REGISTRY.md` must always match the existing `SKILL.md` files — if it drifts, it lies to the next
Claude.

<!-- SKILLS-INDEX-START -->
[Project Skills Index]|root:.claude|IMPORTANT:Prefer retrieval-led reasoning over pre-training.Read SKILL.md first,then related files.|skills/business-rules-guard:{SKILL.md,audit.md,format.md,workflow.md}|skills/catalyst-cli:{SKILL.md,references/origin-conciliation.md,references/schema-versioning.md}|skills/catalyst-cross-bounded-context-ports:{SKILL.md}|skills/catalyst-schema:{SKILL.md,patterns-workflow.md,types-reference.md}|skills/catalyst-skill-creator:{SKILL.md,SKILL-TEMPLATE.md}|skills/catalyst-update-skill-registry:{SKILL.md}|skills/openspec-apply-change:{SKILL.md}|skills/openspec-archive-change:{SKILL.md}|skills/openspec-explore:{SKILL.md}|skills/openspec-propose:{SKILL.md}|skills/typescript:{SKILL.md}|commands:{apply.md,archive.md,audit.md,catalyst-dev-mode.md,check.md,create-schema.md,document.md,explore.md,load-skill.md,promote.md,propose.md,review-module.md}|agents:{catalyst-schema-manager.md}|skills:{REGISTRY.md}
<!-- SKILLS-INDEX-END -->
