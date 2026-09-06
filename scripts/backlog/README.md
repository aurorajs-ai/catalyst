# `backlog` dispatcher

The reconciler that turns a `Queued` Backlog.md task into a running headless worker and, on
completion, into a merge-ready PR. This is a stub — the full module table, on-disk data layout
under `.backlog/.dispatch/`, and troubleshooting guide land with task 8.1 once the dispatcher
core (Phase 3) is implemented.

## Installing the launchd recovery timer

The `onStatusChange` callback in `.backlog/config.yml` is the primary trigger; the launchd agent
below is the recovery path for a trigger that never fires (a missed status change, a crash before
the callback ran). Both invoke the same `scripts/backlog/dispatch.ts` entry point.

1. Copy the template and fill in your machine's paths (`which npx` for the absolute binary path,
   and your main checkout path for `WorkingDirectory`/`StandardOutPath`/`StandardErrorPath`):
   ```bash
   cp scripts/backlog/dev.aurora.backlog-dispatch.plist \
     ~/Library/LaunchAgents/dev.aurora.backlog-dispatch.plist
   # edit the copied file: ProgramArguments[0] and every absolute path
   ```
2. Make sure `.backlog/.dispatch/` exists before the first load — the shell that runs
   `onStatusChange` redirects its output into that directory and cannot create it itself:
   ```bash
   mkdir -p .backlog/.dispatch
   ```
3. Load it:
   ```bash
   launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/dev.aurora.backlog-dispatch.plist
   ```
4. To stop and remove it:
   ```bash
   launchctl bootout gui/$(id -u)/dev.aurora.backlog-dispatch
   rm ~/Library/LaunchAgents/dev.aurora.backlog-dispatch.plist
   ```

Validate any edit to the plist before loading it: `plutil -lint dev.aurora.backlog-dispatch.plist`.
