# Pipeline sets

`catalyst pipeline` installs one **set** into the project: the files a CI/CD platform needs to deploy to one hosting platform. It records the set in `aurora.lock.yaml` (`pipeline: <ci-platform>/<hosting-platform>`) and merges the files through the `aurora/scaffold` branch, like `catalyst add`; `catalyst upgrade` and `catalyst add` then render the declared set too. This README explains the sets; the render never copies it.

## Layout

```
pipeline/
  <ci-platform>/            e.g. github
    <hosting-platform>/     e.g. coolify
      <files laid out as they land in the project>
```

A set's files sit at the paths where they are written, relative to the project root. `github/coolify` holds `.github/workflows/deploy.yml`, `backend/Dockerfile`, `backend/Dockerfile.dockerignore`, `frontend/Dockerfile` and `frontend/Dockerfile.dockerignore`. The render carries every file of the declared set (dotfiles included). An existing project file is merged, never overwritten: there is no overwrite flag, and a pristine file is restored with `git checkout aurora/scaffold -- <path>`.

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
3. Add a test beside `test/commands/pipeline/` that asserts the set's files, and check that `npm pack --dry-run --ignore-scripts` lists them under `dist/templates/pipeline/` after a build (dot-directories included).
4. Document the set's prerequisites in the CLI README.
