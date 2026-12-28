# Tasks

## 1. Read the stream and the board

- [x] 1.1 Read the outcome and the report from the last `result` event (test first)
- [x] 1.2 Carry the questions and answers of the board into `Task` (test first)

## 2. Ask

- [x] 2.1 Accept `--ask-file` in the wrapper: alone, path inside the slot, non-empty text (test first)
- [x] 2.2 Record the question whole and remove the file only on success (test first)

## 3. Do not launch without answers

- [x] 3.1 Add the open-questions guard after the permission guard and before the dependency guard (test first)
- [x] 3.2 Name the open questions, or their absence, in the `Blocked` comment and the notification (test first)
- [x] 3.3 Put the answered questions in the worker prompt and in the parent close prompt (test first)

## 4. Instructions and documentation

- [x] 4.1 Tell the worker how to ask in `worker-addendum.md` and in the parent close brief
- [x] 4.2 Update `CLAUDE.md`, the `catalyst-backlog` skill and `/task` for interactive sessions
- [x] 4.3 Update the README of the dispatcher

## 5. Close

- [x] 5.1 Check the whole path with the real 2.1.0 on a throwaway board: ask, `--needs-feedback`, block,
  answer, relaunch prompt
- [x] 5.2 Regenerate the template mirror and run the backlog, packager, hook and CLI suites
- [x] 5.3 SPEC CONFORMITY: a read-only verifier in fresh context walks every requirement and scenario
- [ ] 5.4 FINAL verification: one blind judge (`judgment-day`, single-judge mode), then fix what is confirmed
