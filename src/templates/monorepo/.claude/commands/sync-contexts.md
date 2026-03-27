Synchronize the root CLAUDE.md with the actual state of all project environments.

## What This Command Does

Scans all project directories in the monorepo, detects their framework versions
from package.json, and updates the root CLAUDE.md to reflect the current state of
all environments.

## Step-by-Step Workflow

### 1. Discover Projects

Scan the monorepo root for directories that contain BOTH a `package.json` and a
`CLAUDE.md`. Each of these is a project environment. Classify them:

- If the directory name contains `-lite` → Lite environment
- Otherwise → Standard environment
- If it starts with `backend` → Backend project
- If it starts with `frontend` → Frontend project

### 2. Extract Version Information

For EACH discovered project, read its `package.json` and extract:

- **Backend projects**: `@nestjs/core` version from dependencies
- **Frontend projects**: `@angular/core` version from dependencies
- Also note: the project name from `package.json` → `name` field (used for
  `pnpm --filter`)

For frontend projects, also detect:

- Template name (Fuse, Spark, or other) — look in `CLAUDE.md` for template
  references
- Tailwind version: check for `tailwindcss` in dependencies/devDependencies
- SSR support: check for `@angular/ssr` in dependencies

### 3. Read Each Project's CLAUDE.md

Extract the first heading (e.g., `# Aurora Backend (Standard)`) and the
Technology Stack or first description paragraph. This gives context about what
each project is.

### 4. Update Root CLAUDE.md

Update these sections in the root `CLAUDE.md`:

#### 4a. Monorepo Structure

Update the directory tree to list all discovered projects with their correct
descriptions. Format:

```
├── <dir>/          # <description> (<environment>)
```

Example:

```
├── backend/          # NestJS 10 API (standard)
├── backend-lite/     # NestJS 11 API (lite)
├── frontend/         # Angular 19 admin panel (standard)
├── frontend-lite/    # Angular 21 admin panel (lite)
```

#### 4b. Work Environments Table

Update the environments table. Group projects by environment (standard/lite):

```markdown
| Environment | Backend dir     | Frontend dir     | Start command   |
| ----------- | --------------- | ---------------- | --------------- |
| Standard    | `backend/`      | `frontend/`      | `pnpm dev`      |
| Lite        | `backend-lite/` | `frontend-lite/` | `pnpm dev:lite` |
```

Verify start commands against root `package.json` scripts.

#### 4c. Before Working in Any Project

Update the list to include ALL discovered projects:

```markdown
- Working in `<dir>/` → Read `<dir>/CLAUDE.md`
```

#### 4d. Technology Stack Table

Update with actual detected versions. Split rows when standard and lite use
different versions:

```markdown
| Layer             | Stack                                                |
| ----------------- | ---------------------------------------------------- |
| Backend Standard  | NestJS X, Sequelize, PostgreSQL, GraphQL + REST, ... |
| Backend Lite      | NestJS Y, ...                                        |
| Frontend Standard | Angular X, Material, Tailwind vN, Template, ...      |
| Frontend Lite     | Angular Y, Material, Tailwind vN, Template, SSR, ... |
```

If both standard and lite use the SAME version for a layer, merge them into a
single row (e.g., just `Backend`).

#### 4e. Common Commands

Verify that all commands in the root `package.json` → `scripts` are documented.
Add any missing ones, remove any that no longer exist.

### 5. Verify Consistency

After updating, verify:

- Every project directory listed in "Monorepo Structure" has a matching entry in
  "Before Working in Any Project"
- Every environment in the "Work Environments" table has corresponding entries in
  "Monorepo Structure"
- Version numbers in "Technology Stack" match what was read from package.json
- Commands in "Common Commands" match root package.json scripts

### 6. Report

Present a summary table:

| Project        | Framework   | Version | Template | Environment |
| -------------- | ----------- | ------- | -------- | ----------- |
| backend        | NestJS      | X.Y     | Aurora   | Standard    |
| backend-lite   | NestJS      | X.Y     | Aurora   | Lite        |
| frontend       | Angular     | X.Y     | Fuse     | Standard    |
| frontend-lite  | Angular     | X.Y     | Spark    | Lite        |

Show what changed in the root CLAUDE.md (added/updated/removed entries).

## Important

- Do NOT modify any project's own CLAUDE.md — only the ROOT CLAUDE.md
- Preserve the CRITICAL rule about working in one environment at a time
- Preserve all other sections in root CLAUDE.md that are not listed above (Rules,
  How to Use Skills, Working Across Projects, Aurora YAML Schemas, Skills Index)
- Run Prettier on the root CLAUDE.md after editing
