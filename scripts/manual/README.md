# Manual scripts

Build tools of the user manual (`blueprint/<bc>/manual/`, `docs/manual/`). Authoring rules live in the
skill `.claude/skills/catalyst-user-manual/SKILL.md`.

| Script | Command | Does |
| --- | --- | --- |
| `dossier.ts` | `pnpm manual:dossier <bc>` | Lists the evidence of a bounded context, grouped by module |
| `record.ts` | `pnpm manual:record <bc> [<lang>]` or `pnpm manual:record --general [<lang>]` | Records the videos declared by the steps files of a bounded context, or of the general chapters |
| `compile.ts` | `pnpm manual:compile` | Compiles chapters and tours to the JSON the backend serves and publishes the videos |

Tests: `pnpm test:manual`.

## Tour files

A general chapter may have a tour too: `docs/manual/<lang>/tours/<chapter>.yaml`, with one more
top-level key, `screen: list | form`, and steps whose `target` is a bare role (`header`, `help`,
`main-action`, `filter`, `table`, `save`). Its tour id is `general.<screen>`, the same in every
language; the compile fails on a missing or unknown `screen`, a role outside the list, and two general
tours of one language with the same `screen`. A bounded-context tour that declares `screen` fails.
Every tour in the index carries `title` (its chapter title) and `screen` (`null` outside general
tours).

A chapter may have a guided tour: `blueprint/<bc>/manual/<lang>/tours/<chapter>.yaml`, with a single
`steps` list of `{ target, title, text }` (format in the skill). `pnpm manual:compile` attaches it to
the chapter as `tour` in `manual-index.<lang>.json`, with the chapter id as tour id, and fails on a
tour file without its chapter, on a top-level key other than `steps`, and on a step with a missing,
empty or unknown field, naming the file and the step. A chapter without a tour file has `tour: null`.

## Navigation path

`pnpm manual:compile` writes the menu path of each screen chapter (`Plataforma > IAM > Cuentas`) into
every section as `navPath` and at the start of its introduction. A section adds to it with
`<!-- nav: <translation.key>[, <translation.key>...] -->`: in a chapter with a route the names are appended
(a tab of the screen), in a general chapter they are the full path (a control of the shell).

## Recording cycle

A chapter marks a video with `<!-- video: <slug> -->`. Its steps live in
`blueprint/<bc>/manual/<lang>/videos/<slug>.yaml` (format in the skill). `pnpm manual:record`:

1. Builds the backend (`nest build`, without the compile hook) and the frontend once. The frontend is
   built for backend port 9480 and served on 9481: both ports are fixed, so nothing else may use them.
2. For each steps file:
   1. Creates an empty database `aurora_manual_<slug>_<pid>` with the connection of `backend/.env`.
   2. Starts the built backend on 9480 against it (migrations and seeders at boot, bootstrap
      administrator `admin@aurora.dev`), with Redis database 15 (`REDIS_DB`) for its queues.
   3. Signs in, marks every tour of the manual as seen for the administrator (so no guided tour covers the screen) and runs `setup` in a context without video.
   4. Opens `route` in a context with video and the same session, and runs `steps`.
   5. Converts the recording to MP4 (H.264) at `blueprint/<bc>/manual/media/<slug>.mp4`.
   6. Stops the backend and drops the database.

It never uses the shared database, and its queues live in their own Redis database. A failed step stops the run and names
the video and the step.

`pnpm manual:compile` then replaces each marker with
`<video src="/manual/<bc>/<slug>.mp4" autoplay muted loop playsinline>` and copies the MP4 to
`frontend/public/manual/<bc>/` (git-ignored). It fails on a marker without its MP4 and on a steps file
without its marker, so record before compiling. The MP4 files are versioned in git.

## General videos

A general chapter (`docs/manual/<lang>/*.md`) declares a video with the same marker. Its steps live in
`docs/manual/<lang>/videos/<slug>.yaml` and `pnpm manual:record --general [<lang>]` writes
`docs/manual/media/<slug>.mp4`, with the same cycle as above. The compile publishes it to
`frontend/public/manual/general/<slug>.mp4` and fails on a marker without its MP4 and on a steps file
without its marker. Record on a route every installed project has (`/iam/account`).

## Requirements

- `npx playwright install chromium`, once per machine.
- `ffmpeg` and `psql` on the `PATH`.
- `backend/.env` with the `DATABASE_*` connection of a role that can `CREATE DATABASE`.
- Ports 9480 and 9481 free.
- No `pnpm dev` running in the same checkout: the recorder rebuilds `backend/dist`, which that
  backend runs from.

A fresh install seeds default configuration rows (for example key-values); they may appear in a
recording. Everything the steps type is invented demonstration data.
