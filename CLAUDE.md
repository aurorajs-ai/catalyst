# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

`@aurorajs.dev/core-front` is a shared TypeScript library (npm package) for Aurora frontend projects. It is built with **tsup** (dual CJS/ESM output) and has a peer dependency on `@aurorajs.dev/core-common`. The single entry point is `src/index.ts`.

## Commands

```bash
# Build (clean + tsup)
npm run build

# Dev mode with watch
npm run start:dev

# Tests
npm test                    # Run all tests
npm test -- --testPathPattern=<pattern>  # Run specific test(s)
npm run test:watch          # Watch mode
npm run test:cov            # Coverage report

# Formatting & Linting
npm run format              # Prettier (write)
npm run format -- <file>    # Format specific file
npm run lint                # ESLint with auto-fix

# Publish (interactive version bump + tag + npm publish)
make publish
```

## Architecture

- **Entry point**: `src/index.ts` - single barrel export consumed by tsup
- **Build**: tsup produces `dist/index.js` (ESM), `dist/index.cjs` (CJS), and type declarations
- **Target**: ES2021 with decorators enabled (`emitDecoratorMetadata`, `experimentalDecorators`)
- **Tests**: Jest + ts-jest, test files use `*.spec.ts` pattern, root dir is `src/`

## Conventions

- **Commits**: Conventional Commits enforced via commitlint + husky (`type(scope): subject`). Never add Co-Authored-By or AI attribution.
- **Formatting**: Prettier with single quotes, trailing commas, 2-space indent, 80 char width. Format files immediately after editing with `npm run format -- <file>`.
- **Prettier plugins**: `organize-imports`, `organize-attributes` (Angular attribute ordering), `tailwindcss`.

<!-- SKILLS-INDEX-START -->
[Project Skills Index]|root:.claude|IMPORTANT:Prefer retrieval-led reasoning over pre-training.Read SKILL.md first,then related files.|skills/commit:{SKILL.md}|skills/commit-pr:{SKILL.md}|skills/conventional-commits:{SKILL.md}|skills/prettier:{SKILL.md}|skills/skill-creator:{SKILL.md,SKILL-TEMPLATE.md}
<!-- SKILLS-INDEX-END -->
