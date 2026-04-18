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
│   ├── agents/       # Agent configurations (aurora-schema-manager)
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
each session. Switch with the `/dev-mode` command:

```
/dev-mode framework    # Switch to Framework mode
/dev-mode solution     # Switch to Solution mode
/dev-mode              # Show current mode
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
- Use the Aurora CLI first (`aurora load`, `aurora add`, etc.). Code manually only as last resort.
- Stay within the established architecture. Only add new architecture if imperatively required.
- Optimize for delivering the requirement, not for future flexibility.
- Follow the patterns documented in skills — don't invent new ones.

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
source of truth for the domain model. Use the `aurora-schema` skill when editing them.

## Bounded Context Documentation

Before working on any bounded context, check if `cliter/[bounded-context]/CONTEXT.md` exists and
read it to understand the business domain, modules, and rules. This file contains business logic
documentation specific to each installed bounded context.

## Skills (Auto-invoke based on context)

IMPORTANT: When you detect any of these contexts, IMMEDIATELY read the corresponding skill file
BEFORE writing any code. These are your coding standards.

| Context                                                           | Read this file                                     |
| ----------------------------------------------------------------- | -------------------------------------------------- |
| Aurora CLI commands (load, add, new, provision, deploy, env, etc) | `.claude/skills/aurora-catalyst-cli/SKILL.md`      |
| Analyzing or editing \*.aurora.yaml files, schema validation      | `.claude/skills/aurora-schema/SKILL.md`            |
| QueryStatement, filters, searches, pagination, Operator enum      | `.claude/skills/aurora-criteria/SKILL.md`          |
| Project structure, folder organization, navigating codebase       | `.claude/skills/aurora-project-structure/SKILL.md` |
| Merge .origin.ts files after Aurora CLI regeneration              | `.claude/skills/aurora-origin-merge/SKILL.md`      |
| Generate CONTEXT.md for bounded contexts from code exploration    | `.claude/skills/aurora-context-generator/SKILL.md` |
| Git commits, commit messages, conventional commits                | `.claude/skills/conventional-commits/SKILL.md`     |
| Commit and push changes (/commit command)                         | `.claude/skills/commit/SKILL.md`                   |
| Commit, push and create PR (/commit-pr command)                   | `.claude/skills/commit-pr/SKILL.md`                |
| Code formatting with Prettier (MANDATORY after edits)             | `.claude/skills/prettier/SKILL.md`                 |
| TypeScript strict patterns (types, interfaces, generics)          | `.claude/skills/typescript/SKILL.md`               |
| Additional APIs: custom endpoints, tenant filtering, domain ops   | `.claude/skills/aurora-additional-apis/SKILL.md`   |
| Session logging and reporting                                     | `.claude/skills/logger/SKILL.md`                   |
| Creating new skills, documenting AI patterns                      | `.claude/skills/skill-creator/SKILL.md`            |

<!-- SKILLS-INDEX-START -->
[Project Skills Index]|root:.claude|IMPORTANT:Prefer retrieval-led reasoning over pre-training.Read SKILL.md first,then related files.|skills/aurora-schema:{SKILL.md,patterns-workflow.md,types-reference.md}|skills/openspec-apply-change:{SKILL.md}|skills/openspec-archive-change:{SKILL.md}|skills/openspec-explore:{SKILL.md}|skills/openspec-propose:{SKILL.md}|skills/skill-creator:{SKILL.md,SKILL-TEMPLATE.md}|skills/typescript:{SKILL.md}|commands:{apply.md,archive.md,create-schema.md,create-skill.md,dev-mode.md,explore.md,load-skill.md,propose.md,review-module.md}|agents:{aurora-schema-manager.md}|output-styles:{gentleman.md}
<!-- SKILLS-INDEX-END -->
