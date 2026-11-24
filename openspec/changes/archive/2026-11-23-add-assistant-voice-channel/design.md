# Design

## Context

See proposal.md («Why», «What Changes») for the motivation and the scope; specs/ will hold the
requirements. This section records only the observed state that shapes the approach.

**The ask path is orchestrated by the client, in two calls (observed).**

- `ToolsAssistantService.ask` (`frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.ts:161-230`)
  first runs the `manualSearch` query with the question and the current route (`:176-191`), then sends
  the mutation with `{ lang, conversationId, question, sectionIds, form?, screen? }`, taking the form
  and screen snapshots at send time (`:198-212`), and finally applies the answer with the form
  registration it was sent from (`pushAnswer(answer, sentFrom)`, `:222-224`).
- `ToolsAskAssistantAssistantUsageHandler.main` (`backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.ts:115-219`)
  receives the `sectionIds` the client found; it does not search the manual. It validates form and
  screen, the question length, the quota, reads the sections, the offered actions and the last 5 turns,
  calls `model.ask`, records the usage, filters actions / prefill / form writes / focus
  deterministically and stores the turn. Its principal (`:64-69`) is `{ accountId, accountUsername,
  roleIds, permissions }`, built by the resolver from `@CurrentAccount()` (`backend/src/@api/tools/assistant-usage/resolvers/tools-ask-assistant-assistant-usage.resolver.ts:27-35`).
- The model port `ToolsAssistantModel.ask` (`backend/src/@app/tools/assistant-usage/domain/tools-assistant-model.port.ts:150-152`)
  is the PRD's `ReasoningPort`: neutral types, the offered actions as its own «tools» format and a
  structured JSON answer. The only adapter is Anthropic, bound at
  `backend/src/@config/tools-assistant/tools-assistant.providers.ts:8-10`.
- The assistant status (`backend/src/@app/tools/assistant-usage/application/get-assistant-status/tools-get-assistant-status-assistant-usage.handler.ts:13-14`)
  returns only `isAvailable` (`tools.assistant.isEnabled === true`); the chat reads it
  (`tools-assistant.service.ts:136`).

**The Anthropic folder mixes neutral and provider code (observed).** In
`backend/src/@app/tools/anthropic/shared/`, the system prompt, `userText` and `screenText`
(`functions/tools-anthropic-build-assistant-request.function.ts:11-31`, `:56-155`), the answer JSON
schema (`types/tools-anthropic-assistant-answer.types.ts:18`) and the parser
(`functions/tools-anthropic-parse-assistant-answer.function.ts`) import only port types; only the
request wrapper (`Anthropic.MessageCreateParamsNonStreaming`, `max_tokens`, `output_config`, `effort`,
`:33-53`) is Anthropic-specific. The on-demand contract suite calls Anthropic directly
(`backend/test/assistant-contract/harness/run.ts:1-4`, `:22`), although
`openspec/specs/user-manual-assistant/spec.md` («Every adapter passes the same contract suite») says
every adapter passes it.

**Socket transport and authentication (observed).**

- `@nestjs/websockets` and `@nestjs/platform-socket.io` ^12.0.3 (`backend/package.json:53,58`);
  `socket.io-client` ^4.8.3 (`frontend/package.json:54`). One gateway exists:
  `backend/src/@api/production-planning/production-dashboard/gateways/production-planning-production-dashboard.gateway.ts`
  — handshake middleware in `afterInit`, `IHubSessionManager.verifyAccessToken`, then
  `AccessTokenLivenessService.assertLive`, `InvalidTokenError` → `next(new Error('unauthorized'))`,
  `APP_CORS_ORIGIN` read at module scope for the engine.io `cors` option. It checks no permission. It
  is exported as an array from the flow barrel and spread by the BC module (HR-FLOWS-001).
- `AccessTokenLivenessService.assertLive` returns the `AuthenticatedAccount`
  (`backend/src/@aurora/modules/authentication/infrastructure/strategies/access-token-liveness.service.ts:32`),
  which carries `roles`, `username` and `dPermissions.all` — everything the ask principal needs.

**Stack facts that correct the PRD.** One NestJS 12 backend, no `@nestjs/microservices`, no NATS, no
Python or Docker in the repo. Frontend Angular 22 (`frontend/package.json:25`, `@angular/core ^22.2.0`)
with Spartan `hlm-*` components (`tools-assistant-chat.component.ts:22-31`). The `openai` SDK is a
backend dependency (`backend/package.json:78`) imported nowhere. The runtime is Node 26 (measured
locally: v26.13.0), with a global `fetch` and `WebSocket` (the latter cannot set request headers).

**Measured outside the repo.**

- `@elevenlabs/elevenlabs-js` 2.79.0 (MIT; deps `ws`, `node-fetch@2`, `command-exists`; 33 MB
  unpacked) ships a realtime Scribe client that opens the socket with `ws` and an `xi-api-key` header
  (`dist/wrapper/realtime/scribe.js:49`, `:262`) and supports the manual commit strategy (`:305-307`).
- `sherpa-onnx-node@2.0.2`: `OfflineRecognizer.decodeAsync` and `OfflineTts.generateAsync` (with
  `onProgress` chunks) do not block the event loop; streaming ASR `decode` is synchronous only.
  sherpa-onnx ≥ 2.0.0 dropped espeak-ng: a Piper voice needs phoneme codepoints from an external
  phonemizer or a lexicon, and the published Spanish Piper tarballs ship no lexicon.
- Claude Desktop for Mac voice mode
  (https://support.claude.com/en/articles/11101966-use-voice-mode): a sound-wave button starts it, the
  session lasts until Stop, hands-free answers at natural pauses, push-to-talk is hold-to-speak; no
  documented keyboard shortcut and no auto-close by silence.

## Goals / Non-Goals

**Goals:**

- Voice reuses the WHOLE existing ask path — client orchestration, handler, port — unchanged; the
  voice code only turns audio into a transcript and an answer into audio.
- Each speech piece and the reasoning piece are bound independently in one composition root.
- F2 runs the full voice turn offline on the Mac.

**Non-Goals:**

- Any new assistant capability (operations, confirmations, speaker verification): a separate change.
- Partial transcripts, barge-in (talking over the assistant), streaming the model answer.
- A runtime profile switch (env var or key-value that picks adapters).
- Metering speech providers (minutes, characters): the metrics task that precedes the pilot.
- A local NVIDIA server: F2 covers the Mac only.

## Decisions

### D1 — Voice changes form, never capability (owner decision; PRD clash recorded)

The PRD assumes operations with effects «already require programmatic confirmation». They do not: the
assistant has no side-effect path at all (BR-TOOLS-ASSISTANT-USAGE-004, -005, -006). Voice therefore
keeps exactly today's capabilities: navigate, open a create form, prefill enum/boolean options, focus a
field. Operations with effects, their programmatic confirmation and speaker verification go to a
separate change, which inherits one constraint recorded here: a spoken «yes» comes from STT, is
untrusted input, and never counts as a confirmation without a deterministic validation in code.
Speaker verification (ECAPA) leaves with it: it only gates operations, a voiceprint is special-category
biometric data (GDPR art. 9), and it would be the only reason to introduce Python.

### D2 — The voice turn: transcript to the client, existing ask, then speak the stored turn

Owner decision (2026-11-22): the client orchestrates. Voice reuses the existing text channel
unchanged — `manualSearch`, the form and screen snapshots, `askAssistantAssistantUsageMutation` and
`pushAnswer` — and adds a dedicated flow only at its two edges:

1. **Input**: audio → gateway STT → final transcript → client. The client shows the transcript, then
   sends it through the current text path.
2. **Output**: client → `voice:speak { turnId }` → the gateway reads that stored turn, filtered by id
   AND by the token's account → TTS of `answer` only → audio.

There is no new ask path and no server-side orchestration.

```
browser                                  gateway /tools-assistant-voice           providers
───────                                  ──────────────────────────────           ─────────
phrase (PCM16 16 kHz) ── voice:phrase ─▶ assert live + permission
                                         STT port ─────────────────────────────▶ Scribe / Whisper
          ◀── voice:transcript ───────── final transcript
show transcript in the chat
ToolsAssistantService.ask(transcript)   (unchanged: manualSearch + mutation over HTTP,
                                          form/screen snapshots, pushAnswer)
answer arrives (turnId)
          ── voice:speak {turnId} ─────▶ assert live + permission
                                         read turn (id AND token account) ── answer
                                         TTS port ─────────────────────────────▶ ElevenLabs / sherpa
          ◀── voice:audio (chunks) ───── PCM16 24 kHz
          ◀── voice:audio-end ──────────
play; hands-free resumes listening
```

- **Why the client keeps the ask.** The handler does not search the manual: the client picks the
  `sectionIds` with `manualSearch` and the route, takes the form and screen snapshots, and applies the
  answer against the form registration it was sent from. A server-side orchestration would have to
  replicate the search, receive both snapshots up front and hand the answer back to the same
  `pushAnswer` — a second ask path that drifts from the first. Here the voice path has zero ask code.
- **Transcript visible before anything runs** (PRD security requirement) holds by construction: the
  transcript is a chat message before `ask` is called, and it is ordinary untrusted input for every
  handler defense, the quota and the stored turn (BR-TOOLS-ASSISTANT-USAGE-001, -003).
- **Speak by `turnId`, not by text.** The gateway synthesizes only the `answer` of a turn the handler
  stored for the token's account (lookup by `id` AND `accountId`), so the socket is never a free TTS
  proxy and speaks exactly what the assistant answered. This is an internal read of the account's own
  turn, like the conversation window; the turn read API and its permission
  (BR-TOOLS-ASSISTANT-CONVERSATION-001) are untouched. Only `answer` is spoken; citations and actions
  stay chat buttons.
- **Cost.** One extra socket round trip per turn (transcript back, speak request), tens of
  milliseconds on the LAN against seconds of model time.
- Alternative rejected: server orchestration (`voice:phrase` carries lang, conversationId, route, form
  and screen; the server runs STT → manual search → handler → TTS). Fewer round trips, but it duplicates
  the client orchestration and the snapshot timing, and the answer's form writes still need the client.
- Alternative rejected: client sends the text to speak. Same code size, but it opens a TTS proxy for any
  text and decouples what is spoken from what was answered.

### D3 — Ports: `TOOLS_ASSISTANT_STT` and `TOOLS_ASSISTANT_TTS`, neutral types, one phrase at a time

In `backend/src/@app/tools/assistant-voice/domain/` (barrel `domain/index.ts`):

```ts
/** PCM16 little-endian mono 16 kHz: one whole phrase (VAD end of speech, or the held push-to-talk segment). */
export interface ToolsAssistantSpeechInput { audio: Uint8Array; lang: string }
export interface ToolsAssistantSpeechToText {
  /** Final transcript of the phrase; '' when nothing was understood. No partials in F1. */
  transcribe(input: ToolsAssistantSpeechInput): Promise<{ text: string }>;
}
/** PCM16 little-endian mono 24 kHz, for every adapter. */
export interface ToolsAssistantTextToSpeech {
  synthesize(input: { text: string; lang: string }): AsyncIterable<Uint8Array>;
}
export class ToolsAssistantVoiceError extends Error {}  // provider failure; never carries provider text or keys
```

- Final transcript only (owner decision D9): the VAD already delivers the whole phrase at
  `onSpeechEnd`, so partials would only feed a UI nobody asked for.
- One output format for every adapter: ElevenLabs `pcm_24000` natively; a local voice at another rate
  is resampled inside its adapter (sherpa-onnx resampler). The frontend never converts per provider.
- `AsyncIterable` keeps TTS streaming provider-neutral (HTTP chunks, sherpa `onProgress` chunks).
- Alternative rejected: one `VoicePort` with both directions. STT and TTS are bound independently
  (D4); one interface would force an adapter to implement a direction it does not provide.

### D4 — Per-piece binding in the composition root, no profile switch

`backend/src/@config/tools-assistant/tools-assistant.providers.ts` binds three tokens with fixed
`useClass` values, exactly as `TOOLS_ASSISTANT_MODEL` today (catalyst-provider-composition):

```ts
{ provide: TOOLS_ASSISTANT_MODEL, useClass: ToolsAnthropicAssistantModelService },
{ provide: TOOLS_ASSISTANT_STT, useClass: ToolsElevenLabsSpeechToTextService },
{ provide: TOOLS_ASSISTANT_TTS, useClass: ToolsElevenLabsTextToSpeechService },
```

The local profile is the same file with the local classes; mixing (local STT + Claude) is one line.
Each provider submodule keeps its own barrel, never re-exported by the `tools` core barrels, so an
unbound provider's SDK (`sherpa-onnx-node`'s native binding) is never loaded at boot (HR-BARRELS-002).
Alternative rejected: an env var or key-value profile. It would make every adapter's SDK reachable at
boot and add a runtime branch the owner rejected (D8 of the brief).

### D5 — Gateway `/tools-assistant-voice`: the dashboard handshake plus the ask permission

`backend/src/@api/tools/assistant-voice/` — `index.ts` exports `ToolsAssistantVoiceGateways`,
spread into `tools.module.ts`'s providers inside its customization region (HR-FLOWS-001,
HR-CODEGEN-001); `gateways/tools-assistant-voice.gateway.ts` + spec.

- **Handshake** copies the dashboard gateway: token from `auth.token` or `Authorization: Bearer`,
  `verifyAccessToken`, `assertLive`, refusal with `next(new Error('unauthorized'))`, CORS headers from
  `APP_CORS_ORIGIN` (headers on polling responses only; the bearer token is the sole credential), imports only through the authentication leaf
  sub-barrels (HR-MODGRAPH-001, HR-BARRELS-005). New: the account `assertLive` returns must hold
  `tools.assistant.ask` (`Arr.intersects`, the check `AuthorizationPermissionsGuard` does), and the
  session is refused unless `tools.assistant.isEnabled` is `true` and at least one mode key is `true`.
  No new permission.
- **Every message re-asserts** liveness and the permission with the handshake token's `jti`, and
  re-reads the channel switches (cached key-values). A token that expired or was revoked during a
  long session ends it cleanly: `voice:session-ended` with reason `unauthorized`, then disconnect;
  switches turned off end it the same way with reason `unavailable`; the chat shows it and a new session starts with a fresh
  token.
- **Messages.** In: `voice:phrase { audio, lang }`, `voice:speak { turnId, lang }`. Out:
  `voice:transcript { text }`, `voice:audio` (binary chunk), `voice:audio-end`, `voice:error { code }`,
  `voice:session-ended { reason }`. Errors carry a code the chat translates, never provider text.
- **Bounds.** One phrase at most `MAX_VOICE_PHRASE_SECONDS = 30` (960 000 bytes of PCM16 16 kHz);
  `maxHttpBufferSize` is set explicitly to that size plus framing (the Socket.IO default is 1 MB). A
  longer or malformed phrase (odd byte length, empty) is rejected with a code, never truncated. One
  phrase or speak in flight per socket; a second is rejected.
- The handshake code is copied, not shared: the dashboard gateway lives in another BC, and a shared
  helper would belong in `@aurora/modules/authentication` (framework) — two consumers do not earn that
  extraction yet.
- Alternative rejected: HTTP for both calls (`POST` audio, streamed response). It needs no new
  transport, but hands-free is a session of many phrases and the brief fixes the socket; the gateway
  also gives the session its lifetime (connect = open, Stop = disconnect).

### D6 — Voice application service

`backend/src/@app/tools/assistant-voice/application/tools-assistant-voice.service.ts` (+ barrel), hand
written, no YAML (no aggregate, no table):

- `transcribe(audio, lang)` → STT port; maps any adapter failure to `ToolsAssistantVoiceError`.
- `speak(accountId, turnId, lang)` → reads the turn through the `assistant-conversation` module's
  existing repository filtered by `id` AND `accountId` (same BC, so no bridge: HR-BRIDGES-004), returns
  the TTS iterable of its `answer`; an unknown or foreign turn is `TURN_NOT_FOUND`.
- No quota check: STT/TTS spend no model tokens (BR-TOOLS-ASSISTANT-USAGE-001 is about the model
  provider); measuring them belongs to the metrics task.

### D7 — ElevenLabs adapters (`@app/tools/elevenlabs/`), SDK over raw protocol

Same shape as `@app/tools/anthropic/` (`index.ts`, `infrastructure/`, `shared/`):

- **STT**: Scribe realtime (`wss://api.elevenlabs.io/v1/speech-to-text/realtime`, `audio_format
  pcm_16000`, model from the adapter's constant `scribe_v2_realtime`), manual commit: send the phrase,
  commit, resolve on `committed_transcript`, close. Model id fixed in the adapter (F1 has one
  supported value; a key-value would be config nobody needs yet).
- **TTS**: `POST /v1/text-to-speech/{voice_id}/stream`, model `eleven_flash_v2_5`, `output_format
  pcm_24000`; HTTP because the full text is known (lower latency than the input-streaming socket).
  Voice from key-value `tools.assistant.voiceId`.
- **Key** from `ELEVENLABS_API_KEY`, read on every call, never at boot, never logged — the
  `ANTHROPIC_API_KEY` convention; blank → `ToolsAssistantVoiceError` naming the variable.
- **SDK, not raw.** The realtime socket authenticates with an `xi-api-key` HEADER; the platform
  `WebSocket` cannot set headers, so raw would need `ws` anyway plus our own event protocol. The SDK
  (MIT) already does both, and TTS uses the same client. Cost: 33 MB unpacked, `node-fetch@2`.
  Alternative: `ws` + `fetch` hand-rolled — revisit only if the SDK's size or transitive deps become an
  incident.
- Provider events are narrowed with type guards (HR-ACL-001).

### D8 — Listening modes and key-values

`tools.seed.ts`, region `AI customizations — tools.assistant key-values`, seeded `value: null` through
`TOOLS_KEY_VALUE_SEEDER` (operator values survive):

| Key | Type | Meaning |
| --- | --- | --- |
| `tools.assistant.isPushToTalkEnabled` | BOOLEAN | Offers push-to-talk; anything but `true` is off |
| `tools.assistant.isHandsFreeEnabled` | BOOLEAN | Offers hands-free; anything but `true` is off |
| `tools.assistant.voiceId` | STRING | ElevenLabs voice the TTS adapter speaks with |

The assistant status gains `isPushToTalkEnabled` and `isHandsFreeEnabled` (additive GraphQL fields,
same handler), so the chat offers exactly the enabled modes without the key-value permission. The gesture on the one wave
button chooses the mode (click → hands-free; press and hold ≥ 300 ms → push-to-talk), among the enabled
modes only: a gesture whose mode is off opens no session and the chat hints the valid gesture; none
enabled → no button. Hands-free before any relevance
classifier is the administrator's explicit choice (golden rule 1). The new rules are declared in the
proposal under `Nuevas`; no existing rule is derogated or extended.

### D9 — Frontend (`frontend/src/app/domains/admin/apps/tools/assistant/`)

- `tools-assistant-voice.service.ts`: the session state machine `idle → connecting → requesting-mic → listening →
  processing → speaking → listening … → idle` in hands-free (Stop from any state); push-to-talk runs it
  once and closes by itself after `speaking` (`→ idle`), the socket client, the mic
  (`getUserMedia`, one `MediaStream` handed to `MicVAD.new({ getStream })`), Float32 → PCM16 16 kHz,
  playback of PCM16 24 kHz through an `AudioContext` queue.
- Hands-free: VAD on; `onSpeechEnd` sends the phrase; VAD paused from speech end until playback ends
  (no barge-in, no queued phrases). Push-to-talk: one exchange per hold. The hold opens the channel, records once `listening`; the
  release frees the mic and the VAD at once and sends the phrase; the session closes by itself when the
  answer audio ends, or on an error, an empty transcript or nothing recorded.
- The transcript becomes the user message and goes to the existing `ToolsAssistantService.ask`; when its
  answer arrives, the voice service sends `voice:speak` with its `turnId`. An empty transcript asks
  nothing and returns to listening. `ask` drops a question sent while another is pending, so a
  transcript that arrives then is deferred until the chat settles, and its answer baseline is taken
  only when it is asked. The chat stops an open session when it is collapsed, hidden by a tour or
  destroyed: the Stop control lives in the chat. The client closes a phrase at 30 s (480 000 samples)
  with the phrase-too-long message instead of sending it, so the gateway's `maxHttpBufferSize` is
  never the user's first signal. A handshake refused as `unauthorized` goes to
  `SessionRecoveryCoordinatorService.recoverForOperation()` with the identity generation stamped
  before the handshake, as the Apollo error link does; only a `retry` outcome reconnects, once, with
  the refreshed token. On a terminal outcome the coordinator signs out and navigates to sign-in.
- Chat: one combined button at the bottom-right of the input box, all Spartan; translated error codes. With
  the text area empty (trimmed) and at least one mode enabled it shows the waves and is the voice button;
  with typed text it shows the send arrow and sends; with no mode enabled it is the send button. No
  separate voice row, Stop button or state badge. No mode selector: the gesture on the voice button
  chooses the mode. Idle, a press released before 300 ms starts
  hands-free; a press still down at 300 ms opens a push-to-talk session, and recording starts as soon as
  it is `listening` if the button is still held (released earlier: nothing is sent and the session
  closes). A new hold while the answer is processed or spoken stops the
  session (cutting the audio and discarding the pending answer) and opens a fresh one: the mic was
  released at the last release, so reconnecting is simpler than reusing the socket. A click (released
  before 300 ms) on the pill while the answer is processed or spoken calls Stop: the audio is cut at
  once, the pending answer is discarded and the session closes. A click while opening or listening does
  nothing. Space/Enter follow the same timing, ignoring key repeat.
- Session pill: while a session is open the button becomes a pill (accent at 12 % opacity, accent text)
  with a level indicator and a label. Opening the channel (`connecting`, `requesting-mic`): label
  «Cancel», and the waves shrink into three dots (200 ms); a click ends the opening and the session
  (`idle`, mic and socket released). Ready (`listening` and later): the label cross-fades to «Stop»; in
  hands-free a click on the pill ends the session, in push-to-talk the pill keeps the hold handlers, the
  release ends the recording and a click while processing or speaking stops the session. The phase is also shown in the text area placeholder («Connecting...»,
  the permission wait, «Listening...», processing, speaking); idle it is the normal placeholder.
- Level indicator (`tools-assistant-voice-level.ts`, owned by the voice service as the `levels` signal): an
  inline 20×20 SVG of three 5 px columns (`rx` 2.5, a 5 px column is a circle), centred vertically,
  5 to 16 px. An `AnalyserNode` on the session's own `MediaStream` (no second `getUserMedia`) measures
  three voice bands (85-500, 500-1500, 1500-4000 Hz) every animation frame, smoothed (fast attack, slower
  release, snapping to exact dots in silence). The service exposes the live heights only while the user
  can be heard (hands-free `listening`, push-to-talk while recording) and dots otherwise; the meter is
  destroyed (frame loop stopped, `AudioContext` closed) when the mic is released. With
  `prefers-reduced-motion` the component draws dots only.
- `angular.json` assets: vad-web's worklet and Silero `.onnx`, onnxruntime-web `.wasm`, served from the
  app (no CDN), with `baseAssetPath`/`onnxWASMBasePath` pointing there.
- The mic needs a secure context (HTTPS, or `localhost` in development).

### D10 — F2 spike first, then local adapters

**Spike (time-boxed, M3 Max), each item decided by measurement and recorded in the task:**

1. Local Spanish TTS: option 1 `vits-coqui-es-css10` (character tokens, no phonemizer; NOT verified on
   sherpa 2.x; weights licence NOT verified) vs option 2 Piper `es_ES-davefx-medium` (CC0) + an own
   Spanish grapheme-to-phoneme in TypeScript passed as `phonemeCodepoints`. Option 3 (pin sherpa 1.x
   with espeak-ng → GPL) rejected.
2. LM Studio with a local Spanish model returns JSON that `toolsAssistantParseModelAnswer` accepts
   with `response_format: json_schema`; LM Studio's licence terms for production on a customer server.
3. Whisper `large-v3-turbo` (MIT weights) latency per phrase with `decodeAsync`.

**Spike outcome (measured 2026-11-22, M3 Max 48 GB, Node 26.8.1, `sherpa-onnx-node` 2.0.2):**

| Item | Decision | Measured |
| ---- | -------- | -------- |
| 1. TTS | GO, option 1 `vits-coqui-es-css10` | Loads with `OfflineTts.createAsync` (character tokens, `dataDir: ''`), 22 050 Hz, one speaker; load 434 ms; RTF ≈ 0.035; RSS 220 MB after load; `onProgress` fires once per sentence; `generateAsync` keeps the event loop free. Whisper round trip: 4/5 phrases exact. Weights BSD-3-Clause (Coqui `.models.json`, HF `neongeckocom/tts-vits-css10-es`; tag only, no LICENSE file in the HF repo); CSS10 repo Apache-2.0, audio from LibriVox. Option 2 not needed. |
| 2. LM Studio | GO with conditions | LM Studio 0.4.26, `qwen/qwen3.8-27b` (Apache-2.0), `openai` 7.62.0. `response_format: json_schema` with the real schema accepted 10/10, valid JSON 10/10, parser accepted 9/10 (empty `answer` on a prompt-injection question, rightly refused). 7/10 matched the expected coverage; one answer in English. TTFT 10–15 s, total 13–37 s (median ≈ 18 s), 11–14 tokens/s. `usage.prompt_tokens`/`completion_tokens` present (streaming: final chunk with `include_usage`). Licence: Desktop App Terms (lmstudio.ai/terms, version 2026-08-23) grant use "solely for Your personal and / or internal business purposes" and forbid "service bureau … application service provider … software-as-a-service"; no separate terms found for the headless `llmster`. |
| 3. STT | GO, Whisper `large-v3-turbo` int8 (MIT) | Encoder 675 MB + decoder 361 MB; load 0.7–1.5 s; RSS 1.3–1.8 GB; warm `decodeAsync` 1.1–2.5 s per phrase of 3–5 s (one 4 s outlier), WER 0 on 5 phrases (`say -v Mónica`); event loop free. |

Constraints the spike adds to the adapters:

- STT: sherpa 2.x truncates the transcript at `max_tokens_per_second = 6` by default; the adapter sets
  `stream.setOption('max_tokens_per_second', '15')` per stream.
- TTS: the character frontend silently drops characters outside its token set (digits, `%`, `¿`):
  "21 % de IVA" became "el ediva"; spelled-out text is read correctly.
- Model: Qwen 3.x puts the JSON in `reasoning_content` and leaves `content` empty unless the request sends
  `reasoning_effort: 'none'`; the context length is set explicitly at model load (LM Studio's default changed
  between loads).
- `DYLD_LIBRARY_PATH` is not needed on darwin-arm64 (the addon carries `@loader_path` rpath).

**Local model choice (owner decision 2026-11-23, after 12.1 and 12.2):** demos and common servers use
`google/gemma-4-e4b`; `qwen/qwen3.8-27b` is kept for installations with dedicated AI hardware. The choice
is runtime configuration (key-value `tools.assistant.model`), not code. Measured on the M3 Max, same
40-question contract suite:

| Model | Contract accuracy | Seconds per question (4 parallel) | Voice turn, model time |
| ----- | ----------------- | --------------------------------- | ---------------------- |
| `qwen/qwen3.8-27b` | 82.5 % | ≈ 20 | 50 s cold, 8–21 s warm (prompt reading ≈ 200 tokens/s) |
| `google/gemma-4-e4b` | 72.5 % | ≈ 2.3 | 12 s cold, 5 s warm |
| `qwen/qwen3.6-35b-a3b` (6-bit) | 68 % (validate 57 %; mostly fewer sections cited than expected) | ≈ 2.9 | not measured |
| `google/gemma-4-26b-a4b-qat` | 25 % (28 of 30 failures: `PARTIAL` where `ANSWERED` is expected) | ≈ 2.7 | not measured |

Known Gemma 4B defect seen in 12.2: it can corrupt a cited section id (one malformed id in two turns).

**Adapters:**

- `@app/tools/sherpa/`: `ToolsSherpaSpeechToTextService` (offline Whisper, `decodeAsync`) and
  `ToolsSherpaTextToSpeechService` (`generateAsync` + `onProgress` chunks, resampled to 24 kHz).
  Recognizer and TTS engine created once, lazily on first use, and reused (load time and memory). Model
  file paths in env vars (machine-specific, files outside the repo). The synchronous streaming ASR is
  not used: it blocks the event loop.
- Spanish text normalizer inside the sherpa TTS adapter (owner decision 2026-11-22, after the spike):
  the chosen voice drops every character outside its token set, so the adapter would not speak the text
  it receives. Before synthesis it spells out integers and decimals, `%`, `€` and clock times in Spanish
  and removes the characters the voice's `tokens.txt` does not contain. It lives in the sherpa adapter
  because the defect belongs to this voice: ElevenLabs reads numbers itself, and a spoken-style answer
  from the model (T-438) does not guarantee text without digits or symbols.
- `@app/tools/openai-compatible/`: `ToolsOpenAiCompatibleAssistantModelService` with the `openai` SDK
  against `TOOLS_ASSISTANT_LOCAL_MODEL_URL`; model id from key-value `tools.assistant.model` (as
  today); usage from the response's `usage`, mapped to the port's `{ inputTokens, outputTokens }` so the
  ledger keeps working (BR-TOOLS-ASSISTANT-USAGE-001).
- `sherpa-onnx-node` 2.0.2 needs no library path variable on darwin-arm64 (measured) and its README
  names none; Linux is not measured. Model directories come from `TOOLS_ASSISTANT_LOCAL_STT_MODEL_DIR`
  and `TOOLS_ASSISTANT_LOCAL_TTS_MODEL_DIR`, with fixed file names, documented in the submodule README.

### D11 — Shared model prompt: extract the neutral half of `@app/tools/anthropic/shared/` (F2)

Move to `backend/src/@app/tools/assistant-usage/shared/` (beside the port it serves):
`toolsAssistantBuildModelMessages(input)` → `{ system, messages: { role: 'user' | 'assistant';
content: string }[] }` (today's `SYSTEM_PROMPT`, `userText`, `screenText`), `TOOLS_ASSISTANT_ANSWER_JSON_SCHEMA`
and `toolsAssistantParseModelAnswer` (messages without the provider name). The Anthropic builder keeps
only `model`, `max_tokens`, `output_config` and `effort`; the OpenAI-compatible one maps to
`messages` + `response_format`.

- Why `assistant-usage/shared`: the prompt, schema and parser are the text contract of the port, owned
  where the port is; a sibling provider importing from `@app/tools/anthropic/` would couple two
  providers.
- Done in F2, not F1: the second consumer arrives with F2 (YAGNI).
- The contract suite harness (`test/assistant-contract/harness/run.ts`) is changed to call a
  `ToolsAssistantModel`, so the existing quality suite runs against either adapter, as
  `user-manual-assistant` already requires.
- The `Implementa` paths of BR-TOOLS-ASSISTANT-USAGE-006 that point at the Anthropic builder are
  updated (path edit, allowed in place).
- Risk carried: the schema was shaped by Anthropic's strict-grammar limits; spike item 2 checks LM
  Studio accepts the same schema.

### D12 — Test strategy and runners

Backend `pnpm --filter aurora-back test` (Vitest), scoped to the file under test; frontend
`pnpm --filter aurora-front test -- --include <spec>` (`ng test`). Test-first per task.

- **Shared contract battery per port** (A4): `backend/src/@app/tools/assistant-voice/domain/testing/`
  exports `describeSpeechToTextContract(factory)` and `describeTextToSpeechContract(factory)`; every
  adapter spec calls them with its transport faked (ElevenLabs socket/HTTP mocked; sherpa's native
  binding replaced by a fake module in CI). Cases: format accepted, empty phrase, provider failure maps
  to `ToolsAssistantVoiceError` without provider text, missing configuration, chunks are PCM16 24 kHz
  even-length.
- **Voice service** with fake ports: transcribe passes the phrase through; speak reads only the
  account's own turn; each stage's failure ends the turn with a code.
- **Gateway**: rejects no token, an inactive token, a missing `tools.assistant.ask`, the assistant off,
  both modes off; re-asserts token, permission and switches per message; rejects an oversized phrase and a second in-flight message;
  emits the transcript before anything else.
- **Composition**: the existing `tools-assistant.providers.spec.ts` extended to the three tokens; the
  barrel-isolation test proves importing `tools` core barrels and `@config/tools-assistant/` does not
  load `sherpa-onnx-node` while it is unbound.
- **Frontend**: the voice state machine; the four key-value combinations and the click or hold gesture decide the session and the hint;
  transcript shown before `ask` is called; `voice:speak` sent with the answer's `turnId`;
  VAD paused while processing and speaking.
- **Manual verification**: F1 in the browser with real ElevenLabs + Claude, measuring time to first
  audio (decides whether streaming the answer is needed); F2 fully offline on the Mac with real models
  (hundreds of MB, never in CI). The model adapter passes the on-demand contract suite.

## Architectural artifacts

Each candidate judged against what exists. Two are genuinely new and carry the five points; two follow
an existing pattern.

| Candidate | Verdict |
| --- | --- |
| A1 — `assistant-voice` module with ports `TOOLS_ASSISTANT_STT`, `TOOLS_ASSISTANT_TTS` | **New** (new ports, a new capability of `tools`) |
| Provider folders `@app/tools/elevenlabs/`, `sherpa/`, `openai-compatible/` | **Existing pattern**: `@app/<bc>/<provider>/` from catalyst-provider-composition, already used by `@app/tools/anthropic/`, `@app/business-partner-portal/anthropic/` and `@app/storage-account/azure` |
| Gateway under `@api/tools/assistant-voice/` | **Existing pattern**: the production dashboard gateway's flow barrel + handshake (HR-FLOWS-001); the permission check adds one call, not a shape |
| A4 — shared per-port contract-test battery | **New** (a test convention future adapters must follow) |

### A1 — `assistant-voice` module (`backend/src/@app/tools/assistant-voice/`)

**1. Reason, with evidence.** No port carries audio: the only provider port is the text model
(`tools-assistant-model.port.ts:150-152`), and the PRD asks for interchangeable STT and TTS with
neutral types. Without a port, the ElevenLabs SDK would be called from the gateway and the local
profile would mean rewriting it.

**2. Conflict / overlap check, one by one.**

| Existing mechanism | Fits? | Why |
| --- | --- | --- |
| `TOOLS_ASSISTANT_MODEL` | No | Text in, structured answer out; adding audio would force every model adapter to implement speech and kill per-piece binding. |
| `assistant-usage` module | No | A generated aggregate (the token ledger); hand-written voice code would mix with its regenerated files. It stays the owner of the ask; voice only calls the client-side ask. |
| `@aurora/modules/*` (framework) | No | Voice is a `tools` capability; in `@aurora` it would be framework code coupled to one BC (HR-PORTS-001). |
| `@bridges/tools/*` | No | Bridges are cross-BC; no other BC consumes voice. |
| `mailbox` / `file-storage` descriptors | No | Per-row runtime dispatch for catalogs; voice has one adapter per piece per installation. |

**3. Impact.** One new hand-written module inside `tools` (domain ports + application service), two new
tokens bound in `@config/tools-assistant/`, shipped by the `tools` package (`src/@app/tools`). It
constrains every future speech provider to phrase-in/transcript-out and text-in/PCM-24k-out; partials or
barge-in are deliberate port changes. Maintenance: two interfaces, one service, their specs. Removal:
drop the gateway, the bindings and the folder; nothing else depends on it.

**4. Documentation for future AI runs.** `backend/src/@app/tools/assistant-voice/README.md`:

- Belongs: the two ports and their neutral types, the voice service (transcribe, speak a stored turn),
  the contract battery.
- Does not belong: provider SDKs or types (they go in `@app/tools/<provider>/`), anything that asks the
  model or writes data, quota or metering logic, operations or confirmations.
- Pointers: a «voice» subsection in `backend/.claude/skills/catalyst-tools/SKILL.md` (assistant
  section: ports, keys, gateway, README), followed by `catalyst-update-skill-registry`; a Technical Notes
  paragraph in `blueprint/tools/CONTEXT.md`.

**5. Consent: GRANTED by the owner (2026-11-22), after review of points 1–4.**

### A4 — Shared per-port contract battery (`assistant-voice/domain/testing/`)

**1. Reason, with evidence.** F1 and F2 deliver two adapters per speech port (ElevenLabs, sherpa), and
the PRD requires that «every adapter of a port passes the same tests». Today the only adapter suite is
the model's on-demand quality suite (`backend/test/assistant-contract/`), which needs a real key,
spends money and never runs in CI — it cannot hold behavior every adapter must honor on every commit.

**2. Conflict / overlap check, one by one.**

| Existing mechanism | Fits? | Why |
| --- | --- | --- |
| `backend/test/assistant-contract/` | No | Real provider, on demand, scores answer quality; its README excludes «anything that must pass or fail CI». |
| Per-adapter `.spec.ts` only | No | Each adapter would re-state the port's contract by hand; the two copies drift and the second adapter silently honors less. |
| `it.each` tables | No | Parametrize inputs within one subject, not one suite over several adapters. |
| Barrel-isolation test (provider composition) | No | Checks what loads at boot, not adapter behavior. |

**3. Impact.** A new test convention: a port with more than one adapter exports `describe<Port>Contract`
from `domain/testing/`, and each adapter spec calls it with its transport faked. It runs in the normal
CI suite. It constrains new speech adapters to pass it before binding. Maintenance: one file per port.
Removal: inline the cases into the adapter specs.

**4. Documentation for future AI runs.** A section of the `assistant-voice` README: belongs — behavior
any adapter must honor with a faked transport (format, empty input, error mapping, configuration
errors); does not belong — real-provider calls, quality or latency scoring (the metrics/comparative
task), provider-specific cases (they stay in the adapter's own spec). Pointer from
`backend/.claude/skills/catalyst-backend-testing/SKILL.md` (one line: «a port with several adapters →
shared contract battery, see `assistant-voice` README»), followed by the registry sync.

**5. Consent: GRANTED by the owner (2026-11-22), after review of points 1–4.**

## Risks / Trade-offs

- [ElevenLabs retains audio by default; zero retention is enterprise-only] → GDPR validation by a person
  with legal authority before the pilot; the local profile is the alternative for installations that
  cannot accept it.
- [Non-streaming answer: time to first audio = STT + manual search + full model answer + first TTS
  chunk] → measured in F1 manual verification; streaming the answer is a follow-up only if that latency
  is unacceptable.
- [Hands-free picks up colleagues' speech; no relevance classifier] → meant for headsets; the transcript
  is visible and the assistant has no effects; turn off `isHandsFreeEnabled` or raise the VAD threshold.
  Classifier design kept for the deferred follow-up: port returns `addressed | notAddressed | uncertain`,
  `uncertain` discarded, hands-free only, every call through `quota.check`/`record`
  (BR-TOOLS-ASSISTANT-USAGE-001).
- [Speech providers are not metered: a user can spend STT minutes without asking] → bounded by the
  permission, the switches and the 30-second phrase; metering is the pre-pilot metrics task.
- [vad-web is pre-1.0 and its assets need explicit `angular.json` wiring] → version pinned; assets
  served locally; a spec checks the configured paths.
- [Token expiry in a long session] → per-message liveness check ends the session cleanly (D5).
- [Mic requires a secure context] → HTTPS in every deployment; `localhost` in development.
- [F2: Spanish quality of local voice and model; memory of in-process models; CUDA through the npm
  package not verified] → decided by the spike; F2 covers the Mac only; NVIDIA deferred until a customer
  needs it (CPU works on linux-x64).
- [Copied handshake code in two gateways] → accepted; extract into the framework only when a third
  gateway appears.

## Migration Plan

Additive and off by default: the mode keys seed `null`, so no installation shows a voice button until
an administrator turns one on, sets `tools.assistant.voiceId` and `ELEVENLABS_API_KEY`, and grants
`tools.assistant.ask` as today. Order: ports + voice service, ElevenLabs adapters, gateway, key-values
and status fields, frontend; then the packager mirror. F2 lands after F1 and changes only bindings for an
installation that wants the local profile. Rollback: turn both mode keys off (no button, gateway refuses
sessions); code rollback removes the gateway and the bindings.

## Open questions

None open. Q1 (client vs server orchestration of the voice turn) was closed by the owner on
2026-11-22 in favor of D2: the client orchestrates.
