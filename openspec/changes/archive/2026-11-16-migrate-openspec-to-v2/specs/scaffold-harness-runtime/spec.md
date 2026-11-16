# Spec Delta

## ADDED Requirements

### Requirement: The distributed template ships the OpenSpec workflow skills as regular files

The emitted monorepo template MUST contain `.claude/skills/openspec-{apply-change,archive-change,explore,propose,sync-specs}/SKILL.md` as regular files, even though in the source repository `.claude/skills/openspec-*` are directory symlinks into `.agents/skills/`. The template MUST NOT contain a symlink there nor an `.agents/` directory, so a scaffolded project gets working skills with no dangling link.

#### Scenario: Workflow skills arrive as regular files

- **WHEN** the packager finishes and `packages/cli/src/templates/monorepo/.claude/skills/openspec-*/` is inspected
- **THEN** each of the five directories is a real directory holding a regular `SKILL.md` whose content equals the source skill

#### Scenario: No symlink and no .agents in the template

- **WHEN** the emitted template is searched for symbolic links and for an `.agents/` directory
- **THEN** neither is found

#### Scenario: The packager suite stays green

- **WHEN** `pnpm test:packager` runs after the OpenSpec update
- **THEN** it passes
