---
name: skill-creator
description: >
  Creates new AI agent skills following the Agent Skills spec. Trigger: When user asks to create a
  new skill, add agent instructions, or document patterns for AI.
license: MIT
metadata:
  author: aurora
  version: '1.0'
  auto_invoke: 'Creating new skills, documenting patterns, adding AI instructions'
allowed-tools: Read, Edit, Write, Glob, Grep, Bash, WebFetch, WebSearch, Task
---

## Skill Location (MANDATORY — Resolve BEFORE Anything Else)

Every skill belongs to exactly ONE scope. **You MUST determine the scope before creating or
modifying a skill.** If the user does not specify, **STOP and ask**. Do NOT assume or continue
without a clear answer.

| Scope               | Base path                  | When to use                                                                                                             |
| ------------------- | -------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| **Monorepo (root)** | `.claude/skills/`          | Cross-cutting concerns shared by both backend and frontend (formatting, commits, project structure, schema definitions) |
| **Backend**         | `backend/.claude/skills/`  | Patterns exclusive to the NestJS backend (API design, Sequelize, GraphQL resolvers, services, guards)                   |
| **Frontend**        | `frontend/.claude/skills/` | Patterns exclusive to the Angular frontend (components, Material, Fuse template, state management)                      |

### Decision Flow

```
Does the skill apply to BOTH backend and frontend?
  YES → Monorepo root (.claude/skills/)
  NO  → Is it backend-only (NestJS, Sequelize, REST/GraphQL API)?
          YES → backend/.claude/skills/
          NO  → frontend/.claude/skills/
```

### CRITICAL

- If the user says "create a skill" without specifying scope → **ASK**: "Where should this skill be
  located? Options: monorepo (root), backend, or frontend?"
- Never guess the scope. The user must confirm explicitly or the scope must be unambiguous from
  context (e.g., "skill for Angular components" → frontend).
- Once determined, use the full base path consistently throughout creation and registration.

---

## When to Create a Skill

Create a skill when:

- A pattern is used repeatedly and AI needs guidance
- Project-specific conventions differ from generic best practices
- Complex workflows need step-by-step instructions
- Decision trees help AI choose the right approach

**Don't create a skill when:**

- Documentation already exists (create a reference instead)
- Pattern is trivial or self-explanatory
- It's a one-off task

---

## Skill Structure

```
{base-path}/skills/{skill-name}/
├── SKILL.md              # Required - main skill file
├── assets/               # Optional - templates, schemas, examples
│   ├── template.py
│   └── schema.json
└── references/           # Optional - links to local docs
    └── docs.md           # Points to local documentation
```

Where `{base-path}` is `.claude`, `backend/.claude`, or `frontend/.claude` depending on the resolved
scope.

---

## SKILL.md Template

````markdown
---
name: { skill-name }
description: >
  {One-line description of what this skill does}. Trigger: {When the AI should load this skill}.
license: MIT
metadata:
  author: aurora
  version: '1.0'
---

## When to Use

{Bullet points of when to use this skill}

## Critical Patterns

{The most important rules - what AI MUST know}

## Code Examples

{Minimal, focused examples}

## Commands

```bash
{Common commands}
```
````

## Resources

- **Templates**: See [assets/](assets/) for {description}
- **Documentation**: See [references/](references/) for local docs

```

---

## Naming Conventions

| Type | Pattern | Examples |
|------|---------|----------|
| Generic skill | `{technology}` | `typescript`, `prettier`, `playwright` |
| Aurora-specific | `aurora-{component}` | `aurora-schema`, `aurora-criteria`, `aurora-origin-merge` |
| Testing skill | `aurora-test-{component}` | `aurora-test-api`, `aurora-test-e2e` |
| Workflow skill | `{action}-{target}` | `skill-creator`, `commit-pr` |

---

## Decision: assets/ vs references/

```

Need code templates? → assets/ Need JSON schemas? → assets/ Need example configs? → assets/ Link to
existing docs? → references/ Link to external guides? → references/ (with local path)

```

**Key Rule**: `references/` should point to LOCAL files (`docs/developer-guide/*.mdx`), not web URLs.

---

## Decision: Aurora-Specific vs Generic

```

Patterns apply to ANY project? → Generic skill (e.g., typescript, prettier) Patterns are
Aurora-specific? → aurora-{name} skill Generic skill needs Aurora info? → Add references/ pointing
to Aurora docs

```

---

## Frontmatter Fields

| Field | Required | Description |
|-------|----------|-------------|
| `name` | Yes | Skill identifier (lowercase, hyphens) |
| `description` | Yes | What + Trigger in one block |
| `license` | Yes | `MIT` |
| `metadata.author` | Yes | `aurora` |
| `metadata.version` | Yes | Semantic version as string |

---

## Content Guidelines

### DO
- Start with the most critical patterns
- Use tables for decision trees
- Keep code examples minimal and focused
- Include Commands section with copy-paste commands

### DON'T
- Add Keywords section (agent searches frontmatter, not body)
- Duplicate content from existing docs (reference instead)
- Include lengthy explanations (link to docs)
- Add troubleshooting sections (keep focused)
- Use web URLs in references (use local paths)

---

## Registering the Skill

After creating the skill, register it in the CLAUDE.md of the corresponding scope:

| Scope | Register in |
|-------|-------------|
| Monorepo | Root `CLAUDE.md` — Skills table and Skills Index |
| Backend | `backend/CLAUDE.md` — Skills table |
| Frontend | `frontend/CLAUDE.md` — Skills table |

---

## Checklist Before Creating

- [ ] **Scope resolved** (monorepo / backend / frontend) — MANDATORY first step
- [ ] Skill doesn't already exist (check `{base-path}/skills/`)
- [ ] Pattern is reusable (not one-off)
- [ ] Name follows conventions
- [ ] Frontmatter is complete (description includes trigger keywords)
- [ ] Critical patterns are clear
- [ ] Code examples are minimal
- [ ] Commands section exists
- [ ] Registered in the corresponding CLAUDE.md

## Resources

- **Templates**: See [assets/](assets/) for SKILL.md template
```
