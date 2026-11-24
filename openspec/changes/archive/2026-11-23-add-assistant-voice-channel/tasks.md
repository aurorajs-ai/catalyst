# Tasks

TDD is active for every task that writes hand-written code: the failing test is written and seen to fail
before the implementation. Backend tests: `pnpm --filter aurora-back test <file>`; frontend tests:
`pnpm --filter aurora-front test -- --include <spec>`; always scoped to the file under test. Code that
implements an active business rule cites it with `@rule BR-<BC>-<AGGREGATE>-<NNN>` in the same task.
Generated files (`tools.module.ts`, `tools.seed.ts`, the status handler, resolver and fragment) are edited
only inside their customization regions.

# Phase F1 — Voice channel, service profile

## 1. Ports, neutral types and the contract battery (A1, A4)

- [x] 1.1 Write the failing specs for the voice error and the two contract batteries
      (`describeSpeechToTextContract`, `describeTextToSpeechContract` in
      `backend/src/@app/tools/assistant-voice/domain/testing/`), run against a trivial in-memory fake
      adapter; verify they fail because the ports do not exist
- [x] 1.2 Create `backend/src/@app/tools/assistant-voice/domain/` (barrel `index.ts`): `ToolsAssistantSpeechInput`,
      `ToolsAssistantSpeechToText`, `ToolsAssistantTextToSpeech`, `ToolsAssistantVoiceError`, the tokens
      `TOOLS_ASSISTANT_STT` / `TOOLS_ASSISTANT_TTS` and the batteries; verify the fake adapter passes both
      batteries and each battery fails for a deliberately broken fake (odd-length chunk, leaked provider text)
- [x] 1.3 Write `backend/src/@app/tools/assistant-voice/README.md` (what belongs, what does not, the contract
      battery rules from design A1/A4); verify it states both and that the folder barrel is not re-exported by
      the `tools` core barrels (barrel lint: `pnpm hr:lint-barrels`)
- [x] 1.4 Add the one-line pointer to the batteries in `backend/.claude/skills/catalyst-backend-testing/SKILL.md`
      and a «voice» subsection in `backend/.claude/skills/catalyst-tools/SKILL.md` (ports, keys, gateway, README),
      then run `catalyst-update-skill-registry`; verify `.claude/skills/REGISTRY.md` lists the changed skills

## 2. Voice application service

- [x] 2.1 Write the failing spec `tools-assistant-voice.service.spec.ts` with fake ports and a fake turn repository:
      transcribe passes the phrase through; any adapter failure becomes `ToolsAssistantVoiceError`; speak returns the
      TTS stream of the `answer` only; a turn of another account and an unknown turn give `TURN_NOT_FOUND`; the
      turn lookup is by id AND account; verify the spec fails
- [x] 2.2 Implement `backend/src/@app/tools/assistant-voice/application/tools-assistant-voice.service.ts`
      (barrel; reads turns through the existing `assistant-conversation` repository, no new table or handler) and
      the module wiring inside the `tools` customization region; cite `@rule BR-TOOLS-ASSISTANT-CONVERSATION-001`
      where the own-account turn read is implemented; verify the spec passes

## 3. ElevenLabs adapters

- [x] 3.1 Add `@elevenlabs/elevenlabs-js` 2.79.0 to the backend and verify `pnpm install` leaves the lockfile
      consistent and no other dependency changes
- [x] 3.2 Write the failing specs for `ToolsElevenLabsSpeechToTextService` and `ToolsElevenLabsTextToSpeechService`
      under `backend/src/@app/tools/elevenlabs/`: both call the shared batteries with the SDK transport faked, plus
      their own cases (key read on every call, blank key names `ELEVENLABS_API_KEY` and makes no call, Scribe manual
      commit resolves on the committed transcript, TTS requests `pcm_24000` with the voice from key-value,
      provider events narrowed by type guards); verify they fail
- [x] 3.3 Implement the two adapters (own barrel, `infrastructure/`, `shared/`, models fixed in the adapter, no
      double cast, key never logged); verify the batteries and the own cases pass
- [x] 3.4 Add `ELEVENLABS_API_KEY` to the `tools` package manifest `blueprint/packages/tools.yaml` and to the
      backend environment example; verify the manifest declares it next to `ANTHROPIC_API_KEY`

## 4. Key-values and assistant status

- [x] 4.1 Write the failing specs: the seed declares `tools.assistant.isPushToTalkEnabled` and
      `tools.assistant.isHandsFreeEnabled` (BOOLEAN) and `tools.assistant.voiceId` (STRING) with `value: null`; the
      status handler returns the two flags true only for a value of exactly `true` and leaves `isAvailable`
      unchanged; verify they fail
- [x] 4.2 Add the three keys to `tools.seed.ts` (region `AI customizations — tools.assistant key-values`) and the
      two additive fields to the status handler, resolver and GraphQL fragment inside their customization regions;
      verify the specs pass and the GraphQL schema diff is only the two new fields

## 5. Composition root

- [x] 5.1 Extend `tools-assistant.providers.spec.ts` with the failing expectations: `TOOLS_ASSISTANT_STT` and
      `TOOLS_ASSISTANT_TTS` resolve to the ElevenLabs classes beside `TOOLS_ASSISTANT_MODEL`; importing the `tools`
      core barrels and `@config/tools-assistant/` does not load any unbound provider module; verify it fails
- [x] 5.2 Bind the two tokens in `backend/src/@config/tools-assistant/tools-assistant.providers.ts`; verify the spec
      passes and `pnpm hr:lint-barrels` is clean

## 6. Gateway `/tools-assistant-voice`

- [x] 6.1 Write the failing gateway spec (`tools-assistant-voice.gateway.spec.ts`): handshake refuses no token,
      invalid token, inactive token, missing `tools.assistant.ask`, assistant off, both modes off, and cross-origin
      with `APP_CORS_ORIGIN` unset; every message re-asserts liveness and permission and ends with
      `voice:session-ended` reason `unauthorized`; oversized, empty and odd-length phrases are rejected;
      a second in-flight request is rejected; `voice:transcript` is emitted before anything else;
      `voice:speak` streams `voice:audio` then `voice:audio-end`; errors carry only a code; verify it fails
- [x] 6.2 Implement `backend/src/@api/tools/assistant-voice/` (`index.ts` exporting `ToolsAssistantVoiceGateways`,
      `gateways/tools-assistant-voice.gateway.ts`) copying the dashboard handshake, importing authentication only
      through its leaf sub-barrels, `maxHttpBufferSize` set to the 30 s limit plus framing, and spread the array into
      `tools.module.ts` inside its customization region; verify the spec passes and `pnpm hr:lint-barrels` is clean
- [x] 6.3 Run a real-socket smoke test with a Socket.IO client against the booted backend (no token refused, valid
      token with permission accepted); record the commands and outcome in the task notes

## 7. Frontend

- [x] 7.1 Add `@ricky0123/vad-web` 0.0.31 and `onnxruntime-web` to the frontend and wire their worklet, Silero model
      and `.wasm` assets in `angular.json`; write a failing spec that checks the configured asset paths exist, then
      make it pass
- [x] 7.2 Write the failing spec for `tools-assistant-voice.service.ts`: state machine
      `idle → connecting → listening → processing → speaking → listening`, Stop from any state releases the mic and
      playback; hands-free pauses the VAD from speech end until playback ends; push-to-talk sends only while held;
      the transcript reaches the existing `ToolsAssistantService.ask` and is shown before it; an empty transcript asks
      nothing; `voice:speak` is sent with the answer's `turnId`; `voice:error` and `voice:session-ended` map to
      translated messages; verify it fails
- [x] 7.3 Implement the voice service (socket client, `getUserMedia` stream shared with `MicVAD`, Float32 to PCM16
      16 kHz, PCM16 24 kHz playback queue through an `AudioContext`); verify the spec passes
- [x] 7.4 Write the failing spec for the chat controls: the four key-value combinations decide button and selector;
      wave button, Stop, mode selector and the state indicator (listening / processing / speaking) render with
      Spartan components only; verify it fails
- [x] 7.5 Implement the controls in `tools-assistant-chat.component.ts` and add the i18n keys in `es` and `en`
      following `transloco-i18n`; verify the spec passes and the translation files hold the same keys in both languages

## 8. F1 behavior-level verification and documentation

- [x] 8.1 Manual verification in the browser (`pnpm dev` from the worktree) with real ElevenLabs and Claude: both
      modes, Stop, token expiry, an own turn spoken, time to first audio recorded in the task notes (it decides
      whether streaming the answer is a follow-up)
- [x] 8.2 Update the assistant manual chapter `docs/manual/es/04-asistente.md` and `docs/manual/en/04-asistente.md`
      with the voice button, the two modes and Stop (user-visible behavior only, per `catalyst-user-manual`), then run
      `pnpm manual:compile`; verify the compile passes
- [x] 8.3 Add the Technical Notes paragraph to `blueprint/tools/CONTEXT.md` (ports, keys, gateway, privacy note on
      ElevenLabs retention); verify it names no consumer of another bounded context
- [x] 8.4 Run `node scripts/packager/publish.mjs` and verify the regenerated `tools` package trees include
      `assistant-voice`, `elevenlabs` and the gateway, and that `ELEVENLABS_API_KEY` is in the manifest

# Phase F2 — Spike and local adapters on the Mac

## 9. Spike (time-boxed, M3 Max)

- [x] 9.1 Spike item 1, local Spanish TTS: try `vits-coqui-es-css10` on sherpa-onnx-node 2.x and verify its weights
      licence; if it fails, try Piper `es_ES-davefx-medium` with an own Spanish grapheme-to-phoneme as
      `phonemeCodepoints`; record the chosen voice, licence and measured result in the task notes
- [x] 9.2 Spike item 2, LM Studio with a local Spanish model returns JSON accepted by the answer parser with
      `response_format: json_schema` for the real answer schema; record the model, the result and LM Studio's licence
      terms for production on a customer server
- [x] 9.3 Spike item 3, Whisper `large-v3-turbo` with `decodeAsync`: record the latency per phrase and memory;
      record a go / no-go for each of the three items before any task below starts

## 10. Shared model prompt extraction (D11)

- [x] 10.1 Update `backend/test/assistant-contract/harness/run.ts` and its spec so the harness calls a
      `ToolsAssistantModel` instead of Anthropic directly; verify `run.spec.ts` fails first with a fake model, then
      passes, and that the on-demand suite still runs against the Anthropic adapter
- [x] 10.2 Write failing specs for the neutral builder `toolsAssistantBuildModelMessages`, the answer JSON schema and
      `toolsAssistantParseModelAnswer` in `backend/src/@app/tools/assistant-usage/shared/` (moved from
      `anthropic/shared/`, same cases), and for the Anthropic builder keeping only `model`, `max_tokens`,
      `output_config` and `effort`; verify they fail
- [x] 10.3 Move the neutral prompt, schema and parser, rename them without the provider name and adapt the Anthropic
      builder; verify all the Anthropic specs still pass unchanged in behavior
- [x] 10.4 Update the `Implementa` paths of BR-TOOLS-ASSISTANT-USAGE-006 that point at the Anthropic builder and the
      `@rule` citations of the moved functions; verify `pnpm br:validate` and `pnpm br:validate:citations` pass

## 11. Local adapters

- [x] 11.1 Add `sherpa-onnx-node` 2.0.2 and verify installation on the Mac; document the library path variables in the
      submodule README
- [x] 11.2 Write the failing specs for `ToolsSherpaSpeechToTextService` and `ToolsSherpaTextToSpeechService` under
      `backend/src/@app/tools/sherpa/`: both call the shared batteries with the native binding replaced by a fake
      module; model paths read from env and named when missing; engines created lazily once and reused; TTS resamples
      to 24 kHz; STT sets `max_tokens_per_second` on each stream; TTS synthesizes the normalized text; plus the
      failing spec of the Spanish text normalizer (integers, decimals, `%`, `€`, clock times, characters outside the
      voice's tokens removed); verify they fail
- [x] 11.3 Implement the two sherpa adapters and the normalizer (own barrel, `decodeAsync` and `generateAsync` with
      `onProgress`, the voice chosen by the spike); verify the batteries and own cases pass
- [x] 11.4 Write the failing spec for `ToolsOpenAiCompatibleAssistantModelService` under
      `backend/src/@app/tools/openai-compatible/`: URL from `TOOLS_ASSISTANT_LOCAL_MODEL_URL` read on every question
      and named when blank (no call, no usage), model id from `tools.assistant.model`, `response_format` from the
      shared schema, usage mapped to `{ inputTokens, outputTokens }`, provider payload narrowed by type guards;
      verify it fails
- [x] 11.5 Implement the OpenAI-compatible adapter with the `openai` SDK; verify the spec passes
- [x] 11.6 Declare `TOOLS_ASSISTANT_LOCAL_MODEL_URL` and the local model path variables in `blueprint/packages/tools.yaml`;
      extend the composition spec to show the local profile is the same file with the local classes and that the
      barrel-isolation test proves `sherpa-onnx-node` is not loaded while unbound
- [x] 11.7 Document the local profile in `blueprint/tools/CONTEXT.md` and in the voice subsection of
      `backend/.claude/skills/catalyst-tools/SKILL.md`, then run `catalyst-update-skill-registry`; verify the registry
      is in sync

## 12. F2 verification

- [x] 12.1 Run the on-demand contract suite against the OpenAI-compatible adapter with the local model and record the
      scores next to the Anthropic ones in the task notes
- [x] 12.2 Manual verification fully offline on the Mac with the three ports bound locally (network disabled): a spoken
      question is transcribed, answered and spoken; record per-stage latency in the task notes

# Closing gates (fresh context, not run by the implementer)

## 13. Conformity, security and defect review

- [x] 13.1 SPEC CONFORMITY: a read-only verifier (Read/Grep/Glob plus Bash for scoped tests, no edits) walks every
      requirement and scenario of both delta specs (`tools-assistant-voice`, `user-manual-assistant`) and classifies each
      as implemented, partial or missing with file:line and the covering test; any partial or missing item goes back to
      implementation before 13.2
- [x] 13.2 SECURITY REVIEW: run `/security-review` over the diff in fresh context (the gateway touches token
      verification, permissions, a new socket endpoint, secrets in the environment and raw audio input); fix confirmed
      findings before 13.3
- [x] 13.3 FINAL VERIFICATION: `judgment-day` with two blind judges (Complex; the change touches an authorization
      boundary), orchestrator verifies every severe finding, fix, one scoped re-judge; the review also judges test quality
      (would each new test fail if the logic it covers broke?)
- [x] 13.4 Run the CI-equivalent gates and verify they pass: `pnpm --filter aurora-back test`, `pnpm --filter aurora-front test`,
      `pnpm hr:validate`, `pnpm br:validate`, `pnpm br:validate:citations`, and the packager mirror check

## Workflow follow-up

- Open the pull request to `main` after every acceptance criterion of T-433 is ticked with its evidence.
- Archive the change after review; then run `/business-rules:promote` for the three rules declared under `Nuevas`
  in the proposal and record the outcome in the Backlog task.
- Verify the archived result.
