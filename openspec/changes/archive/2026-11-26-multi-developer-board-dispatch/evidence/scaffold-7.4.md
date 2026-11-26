# Evidence for task 7.4: `catalyst new` creates the graph holder

Measured on 2026-11-25 with the local compiled CLI of this branch (`pnpm cli:build`, after
`node scripts/packager/monorepo.mjs`), in a scratch directory outside the repository:

```
env -u NODE_OPTIONS node packages/cli/bin/run.js new demoapp < /dev/null    # exit 0
```

## The project has exactly one `board:graph` task

`backlog task list --plain` in `demoapp`:

```
To Do:
  [chore] T-1 - Grafo de dependencias del tablero (generado, no editar)
```

Files carrying the label (`rg -l -- "- board:graph" .backlog/tasks`): exactly one,
`.backlog/tasks/t-1 - Grafo-de-dependencias-del-tablero-generado-no-editar.md`. Its labels are
`tier:minor`, `lane:frontier`, `path:direct`, `bc:board`, `mode:supervised`, `board:graph`; it has
`ordinal: 1`, no assignee and no `Test command:`.

## Its description starts with the view header

The description section of that file opens with:

```
Solo muestra dependencias DECLARADAS: que una tarea aparezca en "LISTAS" significa que no tiene
ninguna dependencia abierta declarada, no que no haya conflicto con otro trabajo en curso.

Esta vista informa sobre el orden; no autoriza a encolar ninguna tarea.
```

## `.backlog/tasks/` is not part of the `aurora/scaffold` commit

`git show --stat=200 --format= aurora/scaffold | rg -c "\.backlog/tasks/"` finds no match (the
commit changes 1566 files, none under `.backlog/tasks/`). `git ls-tree -r --name-only aurora/scaffold`
does list the two files this change ships: `.backlog/team.yaml` (the empty roster) and
`.github/workflows/backlog-graph.yml`. The holder is an untracked file in the working tree of `main`
(`git status --short` shows `?? .backlog/tasks/`), created after the install.
