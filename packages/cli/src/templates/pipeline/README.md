# Pipeline sets

`catalyst pipeline` copies one **set** into the project: the files a CI/CD platform needs to deploy to one hosting platform. This README explains the sets; `catalyst pipeline` never copies it.

## Layout

```
pipeline/
  <ci-platform>/            e.g. github
    <hosting-platform>/     e.g. coolify, plesk
      <files laid out as they land in the project>
```

A set's files sit at the paths where they are written, relative to the project root. `github/coolify` holds `.github/workflows/deploy.yml`, `backend/Dockerfile`, `backend/Dockerfile.dockerignore`, `frontend/Dockerfile` and `frontend/Dockerfile.dockerignore`. The command lists every file of the chosen set (dotfiles included). If any destination exists it writes nothing and names every existing file; `--force` overwrites them all.

The CLI build copies `src/templates` to `dist/templates`, and the command reads the sets next to the compiled module, so a set ships in the package under `dist/templates/pipeline/`.

## What belongs in a set

- Plain files, copied byte for byte: no template syntax, no placeholders.
- Only what is the same for every project: the workflow, the Dockerfiles and their ignore files.
- Names a scaffolded project always has (`aurora-back`, `aurora-front`, `backend/`, `frontend/`). No bounded-context name and no name of this monorepo.

## What does not belong

- Anything a project chooses (domains, repository, server, secrets): it comes from `aurora.yaml`, the encrypted environment file, or GitHub secrets and variables set by `catalyst provision`.
- Secrets or key material of any kind.
- Files that only explain the set, such as this README, at any level below a hosting platform directory.

## Adding a set

1. Create `<ci-platform>/<hosting-platform>/` and lay out its files as they should land.
2. If the CI platform or the hosting platform is new, nothing else is needed: the prompts list the directories.
3. Add a test beside `test/commands/pipeline/` that copies the set and asserts its files, and check that `npm pack --dry-run --ignore-scripts` lists them under `dist/templates/pipeline/` after a build (dot-directories included).
4. Document the set's prerequisites in the CLI README.
