# Tasks

Backlog task: T-438. TDD is active for every hand-written task (red → green → refactor). Backend
runner: `pnpm --filter aurora-back test <file>` scoped, group runner `pnpm --filter aurora-back test
src/@app/tools/`; frontend runner: `pnpm --filter aurora-front test -- --include <spec>`.

## 1. Spike: streaming strict structured output per adapter (measured, decides D5)

- [x] 1.1 Record the AC#1 echo-cancellation prototype result in the T-438 task notes (the three runs of design.md Context, the one-Mac / one-volume limit, and the decision of D1); verify the note exists and AC#1 is ticked with it as evidence
- [x] 1.2 Throwaway script outside `backend/src/` against Anthropic (`messages.stream` or `create({ stream: true })` with the real `output_config` json_schema and `effort: 'low'`, the real `toolsAssistantBuildModelMessages` output): record whether the stream is accepted, the JSON is valid and parsed by `toolsAssistantParseModelAnswer`, `answer` arrives first, time to first `answer` delta vs time to full answer, and where usage arrives; verify with 5 real questions recorded in the task notes
- [x] 1.3 Same spike against LM Studio (`chat.completions.create` with `stream: true`, `stream_options: { include_usage: true }`, `response_format` json_schema strict, `reasoning_effort: 'none'`, model `google/gemma-4-e4b`); verify with 5 real questions recorded in the task notes
- [x] 1.4 Gate: if either adapter does not stream valid structured output or does not emit `answer` first, stop and return the decision to the owner (it changes D3's value for that profile); otherwise record GO per adapter in design.md D5 and the task notes

## 2. Model port: streaming method and incremental answer extraction

- [x] 2.1 Write the failing spec of `toolsAssistantExtractAnswerDeltas` (`backend/src/@app/tools/assistant-usage/shared/functions/`): escapes `\" \\ \n \t`, `\uXXXX`, an escape and a surrogate pair split across two deltas, `answer` closing mid-delta, empty `answer`, deltas after `answer` closed yield nothing; verify it fails
- [x] 2.2 Implement the extractor and export it from the `shared` barrel; verify 2.1 passes
- [x] 2.3 Add `ToolsAssistantModelStreamEvent` and `askStream` to `ToolsAssistantModel` (`domain/tools-assistant-model.port.ts`), no provider type in the port (HR-PORTS-001); verify `tsc` reports every adapter and fake that must implement it
- [x] 2.4 Write the failing spec of `askStream` in `tools-anthropic-assistant-model.service.spec.ts` with the SDK stream faked: deltas joined equal the final `answer`, the `complete` event carries the parsed output and usage, `refusal`/`max_tokens` and an unparsable JSON raise `ToolsAssistantModelError` with usage, a request failure raises it without usage and without SDK text; verify it fails
- [x] 2.5 Implement `askStream` in `ToolsAnthropicAssistantModelService` per the spike's GO, with stream events narrowed by type guards (HR-ACL-001) and the SDK kept inside `@app/tools/anthropic/` (HR-BARRELS-002); cite `@rule BR-TOOLS-ASSISTANT-USAGE-001` on the usage-on-failure path; verify 2.4 passes
- [x] 2.6 Write the failing spec of `askStream` in `tools-openai-compatible-assistant-model.service.spec.ts` (deltas, final usage chunk, missing usage, `length`/`content_filter`, unparsable JSON, missing URL variable); verify it fails
- [x] 2.7 Implement `askStream` in `ToolsOpenAiCompatibleAssistantModelService`, type guards on chunks, `@rule BR-TOOLS-ASSISTANT-USAGE-001`; verify 2.6 passes and `tools-local-adapter-isolation.spec.ts` stays green
- [x] 2.8 Run `pnpm --filter aurora-back test src/@app/tools/` and the barrel-isolation specs; verify green

## 3. Answers for the ear: channel in the model input

- [x] 3.1 Write the failing cases in `tools-assistant-build-model-messages.function.spec.ts`: `channel: 'text'` produces exactly today's output (snapshot taken before the change), `channel: 'voice'` adds the ear instruction only to the last user message, the system prompt is identical for both; verify they fail
- [x] 3.2 Add `channel: 'text' | 'voice'` to `ToolsAssistantModelInput` and the voice instruction in `userText` (outside `SYSTEM_PROMPT`); update the citations of BR-TOOLS-ASSISTANT-USAGE-006 on the touched builder functions; verify 3.1 passes and both adapter specs stay green
- [x] 3.3 Run the on-demand contract suite (`backend/test/assistant-contract/`) once with `channel: 'text'` against the bound adapter; verify the score matches the last recorded one (no regression for typed questions) and record it in the task notes

## 4. Ask handler split into prepare and finish (HR-FLOWS-001)

- [x] 4.1 Write failing specs for `prepare` and `finish` in `tools-ask-assistant-assistant-usage.handler.spec.ts`: `prepare` throws the same errors in the same order (form, screen, length, quota) without calling the model; `finish` records usage, filters citations/actions/prefill/form writes/focus and stores the turn exactly as `main`; the failure helper records usage carried by a `ToolsAssistantModelError`; verify they fail and the existing `main` cases stay green
- [x] 4.2 Split the handler: `prepare(payload, principal, channel)`, `finish(prepared, output, principal, handlerMeta?)`, shared failure mapping; `main` = prepare → `model.ask` → finish with `channel: 'text'`; keep the `@rule` citations of BR-TOOLS-ASSISTANT-USAGE-001, -003, -004, -005 on the methods that now carry each behavior; verify 4.1 and the whole handler spec pass
- [x] 4.3 Export `ManualSearchHandler` from `ManualModule` (`backend/src/@aurora/modules/manual/manual.module.ts`) and verify the `tools` module resolves it in a DI spec through the manual barrel, never the `@aurora/modules` root barrel (HR-MODGRAPH-001)

## 5. Sentence splitter and server-orchestrated voice turn

- [x] 5.1 Write the failing spec of `toolsAssistantSplitSentences` (`backend/src/@app/tools/assistant-voice/application/`): `.`/`!`/`?`/`…` boundaries, decimals `3.5`, thousands `1.000`, times `10:30`, abbreviations (`p. ej.`, `etc.`, `Sr.`), short first sentence merged, final flush, deltas splitting a word; verify it fails
- [x] 5.2 Implement the splitter; verify 5.1 passes
- [x] 5.3 Write a failing spec that runs sherpa's `toolsSherpaNormalizeSpanishText` over the splitter's output of an answer with amounts, percentages and times and gets the same spoken text as over the whole answer; verify it fails or passes for the right reason, then fix the splitter if needed
- [x] 5.4 Write the failing spec of the voice turn in `tools-assistant-voice.service.spec.ts` with fake STT, TTS, model, manual search and handler: transcript reported before search; empty transcript asks nothing; search with the token permissions and the payload route; `prepare` with `channel: 'voice'`; sentences synthesized in order and only `answer` text reaches TTS; cancel stops TTS and still calls `finish`; an abort by disconnect still stores the turn; a model failure records usage and reports a code; verify it fails
- [x] 5.5 Implement the voice turn in `ToolsAssistantVoiceService` (remove `speak` by turn id), with an `AbortController` per turn; cite `@rule` with the placeholder ids of the new rules declared in proposal.md `Nuevas` only after `/business-rules:promote` assigns them (until then cite BR-TOOLS-ASSISTANT-USAGE-001, -003, -004 where behavior is kept); verify 5.4 passes
- [x] 5.6 Run the ElevenLabs and sherpa TTS specs and the contract battery; verify one `synthesize` call per sentence needs no adapter change (green), and update `backend/src/@app/tools/assistant-voice/README.md` (voice turn, streaming, cancel, what does not belong); verify the README names every new public piece

## 6. Gateway protocol

- [x] 6.1 Write failing cases in `tools-assistant-voice.gateway.spec.ts`: `voice:phrase` guards for the new context fields; `voice:speak` has no handler and speaks nothing; principal built from the reasserted account, never from the payload; lock spans the turn and a second phrase is `BUSY`; `voice:cancel-speech` re-asserts, bypasses the lock and aborts only the current turn; `voice:transcript` first, audio chunks, one `voice:audio-end` (none after cancel), `voice:turn` last; each ask handler error maps to its code; disconnect aborts speech and the turn is still stored; verify they fail
- [x] 6.2 Implement the gateway changes (payload type guards, HR-ACL-001; `maxHttpBufferSize` bound for the context; new error codes; remove `TURN_NOT_FOUND`), keeping the flow barrel shape (HR-FLOWS-001) and the authentication leaf sub-barrels (HR-MODGRAPH-001); keep `@rule BR-TOOLS-ASSISTANT-USAGE-007` on the handshake and reassert; verify 6.1 and the whole gateway spec pass
- [x] 6.3 Run `pnpm --filter aurora-back test src/@app/tools/ src/@api/tools/assistant-voice/`; verify green

## 7. Frontend: barge-in, phrase context, streamed playback, stored turn

- [x] 7.1 Write failing cases in `tools-assistant.service.spec.ts`: the ask context is captured by one method used by `ask` and by the voice path; a voice question adds the user message and marks the chat pending; the voice turn result is applied with `pushAnswer` against the form it was sent from; a typed question during a pending voice turn is dropped; typed `ask` unchanged; verify they fail
- [x] 7.2 Implement them in `tools-assistant.service.ts`, citing `@rule BR-TOOLS-ASSISTANT-USAGE-005` and -006 on the context capture and the apply; verify 7.1 passes
- [x] 7.3 Write failing cases in `tools-assistant-voice.service.spec.ts`: `createVad` receives `onSpeechRealStart`; the VAD is never paused in hands-free; `onSpeechRealStart` while speaking stops every source and emits `voice:cancel-speech`, `onSpeechStart` alone does not; a phrase that ends during a turn is held until `voice:turn`/`voice:error`; a phrase is held while a typed question is pending; the phrase carries the context; chunks of two sentences play back to back with no reset of `nextStart`; exactly one audio end per turn; Stop during a turn releases mic and playback at once and still renders the turn, then disconnects; push-to-talk closes when audio and turn are done; the new error codes translate; verify they fail
- [x] 7.4 Implement them in `tools-assistant-voice.service.ts` (remove `onAskSettled` and `voice:speak`), citing `@rule BR-TOOLS-ASSISTANT-USAGE-007` on the session paths it keeps; add the i18n keys of the new error codes (es, en); verify 7.3 passes and `pnpm --filter aurora-front test -- --include src/app/domains/admin/apps/tools/assistant/**` is green
- [x] 7.5 Manual check in the browser (`pnpm dev` from the worktree, ElevenLabs + Claude): hands-free over MacBook speakers, the assistant is not interrupted by its own voice, the user's voice cuts it, the next phrase is answered, the chat shows the full interrupted answer, and a spoken answer has no list or table; record the result in the task notes (AC#2, AC#3)

## 8. Measurement (AC#4)

- [x] 8.1 Measure time to first audio before (current `main` build) and after (this change) with the method of T-433.1 note 8.1 (4 hands-free turns, phrase sent → first `voice:audio`, breakdown STT / search + model to first sentence / first TTS chunk), service profile; verify the after median is lower and record both tables in the task notes and design.md Risks
- [x] 8.2 Record the local profile (LM Studio Gemma 4B) from the group 1 spike data, stating that prompt reading dominates (owner decision: no browser run on the shared configuration); verify the note exists in design.md Risks

## 9. Rules, processes, manual and technical docs (AC#5, AC#6, AC#7)

- [x] 9.1 Run `/processes:check` on the branch; verify `tools` processes are unchanged (or updated) and record «sin cambios | actualizados <ids>» in AC#5
- [x] 9.2 Run `/business-rules:check` on the branch; verify it reports the three derogations and three new rules declared in proposal.md and no other contradiction; update in place the `Implementa` paths of BR-TOOLS-ASSISTANT-USAGE-005 and -006 that moved; run `pnpm br:generate && pnpm br:validate && pnpm br:validate:citations`; record the result in AC#5
- [x] 9.3 Review the `tools` manual with `catalyst-user-manual` (task, diff and chapter `docs/manual/{es,en}/04-asistente.md`, section «Hablar con el asistente»: interrupting the assistant, spoken answers are shorter, the chat keeps the full answer); run `pnpm manual:compile`; record «sin cambios | actualizado <capítulos>» in AC#6
- [x] 9.4 Review the in-repo technical docs: `blueprint/tools/CONTEXT.md` (Assistant voice), `backend/.claude/skills/catalyst-tools/SKILL.md` (Voice section: messages, codes, streaming, `askStream`), `assistant-voice/README.md`; then run `catalyst-update-skill-registry`; verify the registry diff and record the outcome for AC#7 (the docs-project step runs after archive, see Workflow follow-up)
- [x] 9.5 Regenerate the packager mirror (`node scripts/packager/publish.mjs`); verify the `tools` package trees are clean afterwards

## 10. Verification gates

- [x] 10.1 SPEC CONFORMITY in fresh context, read-only verifier (not the implementer): walk every requirement and scenario of `specs/tools-assistant-voice/spec.md` and `specs/user-manual-assistant/spec.md`, classify each implemented / partial / missing with file:line and covering test; send any partial or missing item back to its group before 10.2
- [x] 10.2 `/security-review` over the diff in fresh context (socket authorization and principal, new socket messages and payloads, permissions passed to the manual search, error texts); fix confirmed findings before 10.3
- [x] 10.3 `judgment-day` (two blind judges, orchestrator verifies every severe finding, fix, one scoped re-judge); verify APROBADO
- [x] 10.4 DoD: `pnpm --filter aurora-back test src/@app/tools/` and the frontend assistant specs green; Prettier and `hr:lint-barrels` clean on the diff; every acceptance criterion of T-438 ticked with evidence before the PR

## Workflow follow-up

- Archive the change with `/openspec-archive-change` after the PR is merged and the gates pass.
- Run `/business-rules:promote` on the archived change (deroga BR-TOOLS-ASSISTANT-USAGE-007, -008, -009; three `Nuevas`), write the bodies of the new rules, and record the promoted ids in T-438.
- The change touches `backend/src/@aurora/` and `.claude/`: document the archived change with the `catalyst-docs-from-spec` skill of the docs project and record the docs PR number (or `sin cambios`) in T-438 (AC#7).
