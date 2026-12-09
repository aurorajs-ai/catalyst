# Design

## Context

See proposal.md («Why», «What Changes») for the motivation; specs/ holds the requirements. This section
records only the observed state that shapes the approach. The previous change is
`openspec/changes/archive/2026-11-23-add-assistant-voice-channel/` (decisions D1–D12 there).

**The voice turn is orchestrated by the client today (observed).**

- Gateway `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.ts`:
  `voice:phrase { audio, lang }` → `ToolsAssistantVoiceService.transcribe` → `voice:transcript`
  (`onPhrase`); `voice:speak { turnId, lang }` → `ToolsAssistantVoiceService.speak(accountId, turnId,
  lang)` reads the turn by id AND account and streams the TTS of `turn.answer` → `voice:audio` chunks →
  `voice:audio-end` (`onSpeak`). `run` holds one message in flight per socket (`client.data.inFlight`,
  `BUSY`), re-asserts token, permission and switches on every message. The handshake stores only
  `accountId` and `tokenId` in `socket.data`; `reassert` gets the live `AuthenticatedAccount` (roles,
  username, `dPermissions.all`) on every message.
- Client `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.ts`: on
  `voice:transcript` it calls `ToolsAssistantService.ask(question)` (manual search + GraphQL mutation +
  form and screen snapshots + `pushAnswer`), then sends `voice:speak` with the new `turnId`
  (`onAskSettled`). Hands-free: `onSpeechEnd` only in `listening`, then `vad.pause()` until playback
  ends (`finishTurn` → `vad.start()`). `createVad` passes only `onSpeechEnd` and `onFrameProcessed` to
  `MicVAD.new`. Playback schedules each `voice:audio` chunk on one `AudioContext` with `nextStart`;
  `finishPlaybackIfDone` ends the turn when `voice:audio-end` arrived and no source is playing.
- Ask handler `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.ts`
  `main(payload, principal, handlerMeta)`: read form, read screen, question length, quota check, read
  sections, offered actions, previous turns (5), `model.ask`, `quota.record`, filter citations /
  actions / prefill / form writes / focus, store the turn, return `ToolsAskAssistantResult`. A model
  failure records the usage it carries (`askModel`).
- Model port `backend/src/@app/tools/assistant-usage/domain/tools-assistant-model.port.ts`: one method,
  `ask(input): Promise<ToolsAssistantModelOutput>`. Anthropic adapter: `messages.create` non-streaming
  with `output_config.format json_schema` and `effort: 'low'`. OpenAI-compatible adapter:
  `chat.completions.create` with `response_format json_schema strict` and `reasoning_effort: 'none'`.
  Both build messages with `toolsAssistantBuildModelMessages` (`SYSTEM_PROMPT` fixed and first, then the
  previous turns, then one user message) and parse with `toolsAssistantParseModelAnswer`.
  `answer` is the first property of `TOOLS_ASSISTANT_ANSWER_JSON_SCHEMA`.
- Manual search: `ManualSearchHandler.main({ lang, query, permissions, isFailureLogged, route })`
  (`backend/src/@aurora/modules/manual/application/manual-search.handler.ts`); `ManualModule` exports
  only `ManualSectionReader` today.
- TTS adapters: ElevenLabs is one HTTP stream per `synthesize` call (`eleven_v4_turbo`, `pcm_24000`);
  sherpa normalizes the Spanish text of each call (`toolsSherpaNormalizeSpanishText`) before
  `generateAsync`.

**Measured.**

- Time to first audio, service profile (T-433.1 note 8.1, 4 turns, phrase sent → first `voice:audio`):
  2131–2685 ms; STT 415–534 ms, manual search + model 1394–2027 ms, first TTS chunk 203–221 ms.
- Local profile (T-433.2 note 12.2): Gemma 4B ≈ 3 s per question with ≈ 3574 input tokens; on a cold
  model the prompt reading dominates. Streaming moves the first audio to the first sentence, but it does
  not shorten prompt reading.
- Echo cancellation prototype (T-438 AC#1, throwaway, outside the repo): MacBook speakers, no headset,
  same `getUserMedia` constraints as the app (`{ channelCount: 1, echoCancellation, noiseSuppression }`),
  same VAD (`@ricky0123/vad-web` 0.0.31, Silero v5, default thresholds), 28 s of Spanish speech at
  24 kHz played through an `AudioContext` `BufferSource`.

  | Run | Result |
  | --- | --- |
  | EC on, user silent | `onSpeechStart` 0 times; max speech probability 0.088; 0 % of 929 frames > 0.5 |
  | EC on, user speaks over playback (prompt at 8.00 s) | `onSpeechStart` 9.41 s, `onSpeechRealStart` 9.99 s, `onSpeechEnd` 12.39 s; max p 0.999 |
  | EC off (control), user silent | `onSpeechStart` 0.17 s, end 29.61 s; 88.1 % of frames > 0.5 |

  Limit: one Mac, one volume level, one room.

## Goals / Non-Goals

**Goals:**

- Hands-free behaves as a conversation: the user's voice cuts the assistant.
- The first audio arrives with the first sentence of the model, measured before and after.
- One ask logic for every transport: no second copy of the validation, quota and storing steps.

**Non-Goals:**

- Aborting the model call on barge-in (D8).
- Partial transcripts or streaming speech to text.
- Lowering the local profile's prompt reading time (model or hardware choice, not this change).
- Speculative synthesis of the next sentence while the current one plays (only if the measurement asks
  for it).
- Barge-in in push-to-talk: the existing «new hold during the answer» already covers it.

## Decisions

### D1 — Barge-in: the VAD keeps listening over echo-cancelled playback (supersedes archived D9, hands-free bullet)

The archived D9 paused the VAD from the end of a phrase until playback ended («no barge-in, no queued
phrases»), because echo was unmeasured. The prototype measured that Chrome echo cancellation removes Web
Audio playback from the microphone (Context, table): the assistant's own voice never reached the VAD
threshold, and the user's voice over it did.

- The VAD stays active in hands-free from `listening` through `processing` and `speaking`; the
  `vad.pause()` at the phrase end and the `onSpeechEnd`-only-in-`listening` gate go away.
- Playback stops on `onSpeechRealStart`, not on `onSpeechStart`. `onSpeechRealStart` fires once the
  speech lasts the VAD's minimum speech frames: 0.58 s after `onSpeechStart` in the measurement, so a
  cough or a knock does not cut the answer.
- On `onSpeechRealStart` while `processing` or `speaking`: stop every scheduled source, emit
  `voice:cancel-speech`, and go to recording the new phrase. Its `onSpeechEnd` audio is held until the
  previous turn's `voice:turn` (or `voice:error`) arrives, then sent (D7: one turn in flight per
  socket). The archived risk «hands-free picks up colleagues' speech» now also means a colleague can
  cut the answer: accepted, the transcript stays visible and the mode is meant for headsets or quiet
  places.
- `ToolsAssistantVoiceVadOptions` gains `onSpeechRealStart(): void`, passed to `MicVAD.new`.
- Alternative rejected: keep the pause (no barge-in). It is what AC#2 asks to remove.
- Alternative rejected: stop on `onSpeechStart`. 0.58 s faster, but any short noise would cut the
  answer.
- Alternative rejected: a client-side echo gate (mute the VAD by the playback level). The measurement
  shows the browser already does it; a second gate is a net over a solved problem (golden rule 2).

### D2 — Answers for the ear: the channel travels in the model input, the instruction after the cached prefix

- `ToolsAssistantModelInput` gains `channel: 'text' | 'voice'`. The GraphQL and REST ask send `text`
  (their contracts do not change); the voice turn sends `voice`.
- `toolsAssistantBuildModelMessages` keeps `SYSTEM_PROMPT` and the previous turns byte-identical and,
  for `voice`, appends to the last user message (`userText`) a fixed instruction: the answer will be
  heard — a few short sentences, no lists, no tables, no headings, no section ids or citations read
  aloud, numbers as they are said, spoken tone. The chat shows the same `answer`.
- Why outside `SYSTEM_PROMPT`: the system prompt is the fixed first block of every request so all
  questions share one cacheable prefix; a per-channel system prompt would split the cache in two and
  change what typed questions send.
- BR-TOOLS-ASSISTANT-USAGE-008's guarantee «voice changes only the form» still holds: the instruction
  changes how the answer is written, not what the assistant may do.
- Alternative rejected: a second schema property (`spokenAnswer`). Two texts per turn that can disagree,
  more output tokens, and the chat would show one thing while the ear hears another.
- Alternative rejected: rewriting the answer for the ear after it is produced (a second model call or
  text rules). Doubles latency or cannot remove a list's meaning.

### D3 — The server orchestrates the voice turn (supersedes archived D2 and D6 `speak`)

The archived D2 kept the client orchestration and spoke a stored turn by id; it rejected server
orchestration because it «duplicates the client orchestration and the snapshot timing». Two facts
change the trade-off:

1. **Where the time goes.** T-433.1 note 8.1: of 2.1–2.7 s to first audio, 1.4–2.0 s is the full model
   answer. Only streaming the model output removes that wait, and speaking by stored-turn id is
   incompatible with streaming: the turn is stored only after the answer is complete.
2. **Where streaming can be consumed.** The model streams on the server; the TTS runs on the server.
   With client orchestration the answer text would travel model → server → client (a new GraphQL
   subscription or SSE) → server again to be spoken, which reopens the «client sends text to speak»
   proxy that the archived D2 rejected. On the server the stream goes straight to the sentence splitter
   and the TTS.

The duplication objection is answered by D4 (one handler, split in prepare and finish) and by sending
the client context with the phrase (D7): the snapshots are still taken by the client, at send time.

```
browser                                   gateway /tools-assistant-voice                 providers
───────                                   ──────────────────────────────                 ─────────
voice:phrase {audio, lang, conversationId,
              route, form?, screen?} ───▶ reassert; lock turn
                                          STT ──────────────────────────────────────▶ Scribe / Whisper
          ◀── voice:transcript ────────── transcript (empty → unlock, done)
show user message                         ManualSearchHandler.main(route, permissions of token)
                                          ask.prepare  (form, screen, length, quota, sections,
                                                        actions, previous turns)
                                          model.askStream ───────────────────────────▶ Claude / LM Studio
                                            answer deltas → sentence splitter
                                            sentence → TTS ─────────────────────────▶ ElevenLabs / sherpa
          ◀── voice:audio (chunks) ─────── per sentence, in order
voice:cancel-speech (barge-in) ─────────▶ abort TTS of this turn only
          ◀── voice:audio-end ──────────── once, after the last sentence (unless cancelled)
                                          stream complete → ask.finish (record usage, filter,
                                                        store turn)
          ◀── voice:turn {result} ──────── stored turn; unlock
render with pushAnswer(sentFrom)
```

- Alternative rejected (was chosen in archived D2): client orchestration, speak by turn id. Cannot
  stream; keeps the 1.4–2.0 s wait.
- Alternative rejected: client orchestration with a streamed GraphQL answer and the client sending
  sentences to `voice:speak-text`. Makes the socket a TTS proxy for any text (BR-009's concern) and adds a
  round trip per sentence.

### D4 — One ask handler, split in prepare and finish (HR-FLOWS-001)

`ToolsAskAssistantAssistantUsageHandler` keeps `main` (GraphQL and REST, unchanged behavior) and exposes
the two halves it is made of:

- `prepare(payload, principal, channel)` → `ToolsAskAssistantPrepared` `{ turnId, modelInput, sections,
  offeredActions, form }`: everything up to the model call — read form, read screen, question length,
  quota check, read sections, offered actions, previous turns. Throws the same errors as today.
- `finish(prepared, output, principal, handlerMeta?)` → `ToolsAskAssistantResult`: quota record, the
  deterministic filters, store the turn, build the result.
- `recordFailure(prepared, error, principal)`: the billing-on-failure and log-safe error mapping that
  `askModel` does today, shared by `main` and the voice turn.
- `main` = `prepare` → `model.ask` (through the shared failure mapping) → `finish`.

The voice service calls `prepare`, consumes `model.askStream`, then `finish`. Nothing of the
validation, quota or storing exists twice.

- Alternative rejected: the voice turn calls `main`. It cannot stream (the model call is inside).
- Alternative rejected: a second voice handler copying the steps. Two copies drift (the archived D2's own
  objection).
- Alternative rejected: a new transport-neutral «ask orchestrator» service between handler and model.
  One more hop with no second behavior; the handler already is the single place (HR-FLOWS-001).

### D5 — Streaming method on `TOOLS_ASSISTANT_MODEL`, spike first

The port gains:

```ts
export type ToolsAssistantModelStreamEvent =
  | { type: 'answer-delta'; text: string }          // decoded text of `answer`, in order
  | { type: 'complete'; output: ToolsAssistantModelOutput }; // same parse and usage as ask()

export interface ToolsAssistantModel {
  ask(input: ToolsAssistantModelInput): Promise<ToolsAssistantModelOutput>;
  askStream(input: ToolsAssistantModelInput): AsyncIterable<ToolsAssistantModelStreamEvent>;
}
```

- Failures keep `ToolsAssistantModelError` with `usage` when the provider spent tokens.
- **Incremental `answer` extraction** is neutral and shared: `toolsAssistantExtractAnswerDeltas` in
  `@app/tools/assistant-usage/shared/functions/` turns raw JSON text deltas into decoded `answer` text
  deltas. It handles escapes (`\"`, `\\`, `\n`, `\uXXXX`) and an escape or a surrogate pair split
  across two deltas. It relies on `answer` being the first property of the schema; once `answer`
  closes, the rest of the JSON is only accumulated and parsed at the end with
  `toolsAssistantParseModelAnswer`. A hand-written scanner over one string field, not a partial-JSON
  library: the input is one known first field.
- **Adapters (spike decides each, task group 1):**
  - Anthropic: `messages.stream(...)` (or `create({ stream: true })`) with the same `output_config`;
    `content_block_delta` text deltas feed the extractor; usage from `message_delta`/final message;
    `stop_reason` checks as today. Unverified: strict structured output in streaming mode, and that
    the output keeps the schema's property order.
  - OpenAI-compatible: `chat.completions.create({ ..., stream: true, stream_options: { include_usage:
    true } })` with the same `response_format`; `choices[0].delta.content` feeds the extractor; usage
    from the final chunk (present in T-433.2's spike); `finish_reason` checks as today. Unverified with
    `json_schema` strict in LM Studio streaming.
  - The spike records, per adapter: JSON valid, `answer` first, time to first `answer` delta vs time to
    full answer, usage present. If a provider does not stream structured output or does not put `answer`
    first, the spike stops and the decision returns to the owner (it changes D3's value for that
    profile).
  - **Spike result (2026-11-24): GO for both adapters.** Five real questions each, real request and
    real manual sections (13–21 per question); every stream accepted, every JSON parsed by
    `toolsAssistantParseModelAnswer`, `answer` first in every output.
    - Anthropic `claude-haiku-5-5` (`messages.stream` + `finalMessage()`): first `answer` character
      at 656–1563 ms, full answer at 1180–2318 ms; usage in the final message; `stop_reason`
      `end_turn`; 28–69 deltas per answer (coarse chunks).
    - LM Studio `google/gemma-4-e4b` (`stream: true`, `include_usage`): first `answer` character at
      911–1556 ms warm (4176 ms on the first, cold call), full answer at 2339–8271 ms; usage in the
      last chunk (no `choices`); `finish_reason` `stop`; one delta per token.
- The SDK stream types stay inside `@app/tools/anthropic/` and `@app/tools/openai-compatible/`; provider
  events are narrowed with type guards (HR-ACL-001, HR-BARRELS-002). `ask` stays (GraphQL, REST and the
  contract suite).
- Alternative rejected: replace `ask` with `askStream` everywhere. The typed chat has no consumer for
  deltas; changing it would touch the GraphQL path for no gain (YAGNI).

### D6 — Sentence splitter and per-sentence TTS

- `toolsAssistantSplitSentences` (pure, in `@app/tools/assistant-voice/application/`) receives the
  `answer` deltas and yields complete sentences: a boundary is `.`, `!`, `?`, `…` (and Spanish `¡¿`
  only as openers) followed by whitespace or the end; never inside a number (`3.5`, `1.000`), a clock
  time (`10:30`) or a known abbreviation (`p. ej.`, `etc.`, `Sr.`); the remainder is flushed when the
  answer closes. A very short first sentence (under ~3 words) is merged with the next one so the first
  TTS request is not wasted on «Sí.».
- The voice service synthesizes sentences strictly in order, one TTS call at a time, while the model
  keeps streaming into the splitter's buffer. Each call is the existing `TOOLS_ASSISTANT_TTS.synthesize`
  (the port does not change): ElevenLabs makes one HTTP request per sentence; sherpa normalizes each
  sentence on its own, which is correct because the splitter never cuts a number or a time.
- Cancellation: one `AbortController` per turn; `voice:cancel-speech` or a disconnect aborts it, the
  sentence loop stops pulling and stops emitting, the iterator of the current `synthesize` is closed
  (`return()`), which cancels the ElevenLabs reader and sets sherpa's `cancelled` flag.
- Alternative rejected: ElevenLabs input-streaming WebSocket (text in pieces, audio out). Provider
  specific, not available for sherpa, and the port would change shape; per-sentence HTTP keeps one port
  for both.
- Alternative rejected: TTS on raw deltas without sentences. Prosody breaks mid-sentence and sherpa's
  normalizer would see half numbers.

### D7 — Gateway protocol

| Direction | Message | Payload |
| --- | --- | --- |
| in | `voice:phrase` | `{ audio, lang, conversationId, route, form?, screen? }` |
| in | `voice:cancel-speech` | none |
| out | `voice:transcript` | `{ text }` |
| out | `voice:audio` | binary chunk (PCM16 LE mono 24 kHz) |
| out | `voice:audio-end` | none; once per turn, not sent after a cancel |
| out | `voice:turn` | `{ question, ...ToolsAskAssistantResult, isSpeechFailed? }` |
| out | `voice:error` | `{ code }` |
| out | `voice:session-ended` | `{ reason }` |

- `voice:speak` is removed (no turn-id path, no text path: the server speaks only its own model output,
  the rule replacing BR-009). An unknown message name has no handler.
- **Lock.** The per-socket lock now spans the whole turn, phrase to `voice:turn` / `voice:error`; a
  second phrase is `BUSY` (unchanged rule). `voice:cancel-speech` does not take the lock: it re-asserts
  the session (token, permission, switches, as every message) and aborts the current turn's
  `AbortController`; with no turn in flight it is a no-op.
- **Principal.** Built per phrase from the `AuthenticatedAccount` that `reassert` already returns
  (`id`, `username`, role ids, `dPermissions.all`), as the ask resolver does from `@CurrentAccount()`;
  the payload never names an account or permissions.
- **Manual search.** `ManualSearchHandler.main({ lang, query: transcript, permissions, isFailureLogged:
  false, route })`; `ManualModule` adds `ManualSearchHandler` to its `exports`, reached through its own
  barrel (HR-MODGRAPH-001). The section ids go to `prepare` as `sectionIds`, like the client did.
- **Payload validation.** Type guards for the new fields (HR-ACL-001); `form` and `screen` are passed to
  `prepare` unchanged, which validates them as for GraphQL. `maxHttpBufferSize` grows by a bound for the
  context JSON (form and screen limits of `TOOLS_ASSISTANT_SCREEN_LIMITS` plus the form snapshot),
  stated as a constant beside `MAX_VOICE_PHRASE_BYTES`.
- **Error codes.** Kept: `INVALID_PAYLOAD`, `PHRASE_INVALID`, `PHRASE_TOO_LONG`, `BUSY`, `VOICE_FAILED`.
  Removed: `TURN_NOT_FOUND`. Added, one per refusal of the ask handler, mapped from its error factories
  (`tools-assistant-errors.function.ts`): `ASSISTANT_DISABLED`, `GLOBAL_CAP`, `ACCOUNT_LIMIT`,
  `QUESTION_TOO_LONG`, `INVALID_INPUT`, `INVALID_SCREEN`, `PROVIDER_FAILED`, `TURN_NOT_STORED`. The chat
  translates them to the same messages it shows for the typed path.
- **Speech failure mid-turn.** The audio stops, `voice:audio-end` is still sent once, `finish` stores
  the turn and `voice:turn` is emitted carrying `isSpeechFailed: true`; the service does not throw and
  no `voice:error` follows, so no later message can be lost when push-to-talk closes on the turn. The
  chat renders the answer and shows `VOICE_FAILED`; provider text never leaves the server. A cancelled
  speech is not a failure and leaves the flag off.
- **Disconnect during a turn.** The speech is aborted; the model call, `finish` and the stored turn
  complete (D8); `voice:turn` is simply not delivered.

### D8 — Barge-in cuts only the audio; the turn completes

`voice:cancel-speech` aborts the TTS of the turn; the model stream is consumed to the end, `finish`
records the usage, filters and stores the turn, and `voice:turn` is emitted. The chat shows the full
answer; the next question has it in its window (BR-TOOLS-ASSISTANT-USAGE-003).

- Alternative rejected: abort the model call. The provider still bills the tokens already produced (the
  ledger would need a partial usage the adapters cannot always report), the turn would be half stored
  or missing, and the conversation window would have a question with no answer.

### D9 — Client (`frontend/src/app/domains/admin/apps/tools/assistant/`)

- **Context capture is shared.** `ToolsAssistantService` extracts from `ask` the capture of the ask
  context (route, form snapshot and its registration `sentFrom`, screen snapshot, conversation id, lang)
  into one method used by `ask` and by the voice service, and offers the voice service a way to open a
  voice question (adds the user message from the transcript, marks the chat pending) and to complete it
  with the `voice:turn` result through the existing `pushAnswer(answer, sentFrom)`. A typed question
  sent while a voice turn is pending is dropped exactly as one sent while a typed question is pending.
- **Phrase.** `sendPhrase` emits the phrase with the captured context. A phrase that ends while an
  earlier question of the chat is pending is held and sent when it settles.
- **Barge-in** as D1. `stopPlayback` stops every scheduled source and resets `nextStart`.
- **Playback.** The existing `nextStart` chaining already plays chunks back to back on one
  `AudioContext`; it now spans the chunks of several sentences, and `nextStart` is never reset between
  sentences of one turn. The turn's audio finishes once: `voice:audio-end` received and no source
  playing. The turn itself finishes when `voice:turn` (or `voice:error`) arrives; hands-free goes on
  listening (the VAD never paused), push-to-talk closes when both audio and turn are done.
- **Stop during a turn.** The microphone, the VAD and playback are released at once and the state is
  `idle`; the socket stays open only until that turn's `voice:turn` or `voice:error` arrives, so the
  chat still renders the answer, then disconnects. The client emits `voice:cancel-speech` on that
  socket first, so the server stops synthesizing sentences nobody will hear (D8: only speech is cut). A chat that is destroyed disconnects at once.
- `onTranscript` only adds the user message (no `ask` call); `onAskSettled` and the `voice:speak` emit go
  away.

### D10 — Business rules: derogate and replace three, keep the rest

The catalog never edits an active rule's statement or case table: a semantic change is a derogation plus
a new rule with a new id.

- BR-TOOLS-ASSISTANT-USAGE-009 (speak a stored turn by id): replaced, owner decision.
- BR-TOOLS-ASSISTANT-USAGE-008: its statement names the mechanism D3 replaces («the server only
  transcribes … the chat asks with `ToolsAssistantService.ask`»). Its guarantee (transcript first, same
  defenses, quota and turn, no capability) is kept by the new rule.
- BR-TOOLS-ASSISTANT-USAGE-007: its case 7 says hands-free speech during `processing` or `speaking` is
  never sent; D1 sends it. Every other case is carried over.
- Alternative rejected: `extiende` (an exception rule coexisting with 007/008). An exception that
  contradicts the base rule's statement leaves two active rules that disagree.
- 001, 003, 004, 005, 006, CONVERSATION-001 and USAGE-POLICY-001 keep their statements; 005 and 006 get
  their `Implementa` paths updated in place (allowed), and the code that changes cites them with `@rule`.

### D11 — Measurement of time to first audio (AC#4)

Same method as T-433.1 note 8.1: browser on the worktree, real providers, 4 hands-free turns, time from
phrase sent to first `voice:audio`, with the breakdown STT / search + model to first sentence / first TTS
chunk. Before: the current `main` build (or note 8.1's figures if the same model and voice are used);
after: this change. Service profile (ElevenLabs + Claude) is the target; local profile measured once for
the record, expecting little gain (prompt reading dominates). Results go to the task notes and to this
design's Risks.

### D12 — Test strategy and runners

Test-first per task. Backend: `pnpm --filter aurora-back test <file>` (Vitest), scoped; the group runner
is `pnpm --filter aurora-back test src/@app/tools/` (and `src/@api/tools/assistant-voice/`). Frontend:
`pnpm --filter aurora-front test -- --include <spec>`.

- Extractor: escapes, `\uXXXX` and surrogate pairs split across deltas, `answer` closing mid-delta,
  empty answer, malformed JSON (fails at `complete` as a provider error with usage).
- Splitter: decimals, thousands, clock times, abbreviations, `?`/`!`, short first sentence merge, final
  flush.
- Message builder: `text` identical to before (snapshot of the current output); `voice` changes only the
  last user message; system prompt identical across channels.
- Ask handler: `main` behavior unchanged (existing 814-line spec stays green); `prepare`/`finish` tested
  directly: quota refusal before the model, usage recorded on failure, filters identical.
- Adapters: `askStream` with the SDK stream faked: deltas, usage, stop/finish reasons, refusal and
  truncation map to `ToolsAssistantModelError` with usage.
- Voice service: STT → empty transcript asks nothing; search with token permissions; sentences
  synthesized in order; cancel stops TTS and still calls `finish`; a disconnect still stores the turn;
  only `answer` text reaches TTS.
- Gateway: new payload guards; `voice:speak` gone; lock spans the turn; cancel bypasses the lock but
  re-asserts; error code mapping per handler error; transcript emitted before search; `voice:turn`
  last.
- Frontend: barge-in on `onSpeechRealStart` (not on `onSpeechStart`); held phrase sent after
  `voice:turn`; gapless chaining across sentences; one audio end per turn; Stop during a turn still
  renders the answer; typed ask unchanged; context captured once.

## Architectural artifacts

None new. Each candidate judged against what exists:

| Candidate | Verdict |
| --- | --- |
| `askStream` on `TOOLS_ASSISTANT_MODEL` | A method on an existing port; the archived A1 (point 3) already named streaming and barge-in as deliberate port changes |
| `prepare` / `finish` on the ask handler | The same handler split, not a new layer (HR-FLOWS-001) |
| Extractor, splitter | Functions inside existing modules (`assistant-usage/shared`, `assistant-voice/application`) |
| `ManualSearchHandler` exported by `ManualModule` | One export of an existing provider; consumer in app (allowed direction, HR-PORTS-001) |
| Socket messages | Change of an existing gateway's protocol |

## Risks / Trade-offs

- [Strict structured output may not stream, or not keep `answer` first, in one adapter] → spike first
  (task group 1); a negative result stops the change for that profile and returns to the owner.
- [Partial JSON decoding bugs (escapes, unicode split across chunks)] → dedicated pure function with an
  exhaustive spec; the final text is always the full parse, so a bug can only affect what is spoken,
  never the stored turn.
- [Per-sentence ElevenLabs requests: prosody resets between sentences and one HTTP round trip each] →
  measured in D11; ordered sequential calls keep the audio continuous; speculative next-sentence synthesis
  is the follow-up if gaps are heard.
  Measured (2026-11-24, service profile, claude-haiku-5-5, voice `KHCvMklQZZo0O30ERnVn`, 4 hands-free
  turns each, same questions, WebSocket frame timestamps in the browser):

  | Median of 4 turns | Before (`main`) | After (this change) |
  | --- | --- | --- |
  | Phrase sent → first `voice:audio` | 2905 ms (2783–4218) | 1894 ms (1751–3165) |
  | STT (phrase sent → `voice:transcript`) | 500 ms | 490 ms |
  | `voice:transcript` → first `voice:audio` | 2413 ms | 1421 ms |

  The gain is in the model leg: the first audio starts with the first sentence. No gap between
  sentences was heard, so speculative synthesis stays unbuilt. The before figures are re-measured
  instead of T-433.1 note 8.1 because the configured voice changed.
- [sherpa normalization per sentence] → safe because the splitter never cuts numbers or times; a test
  with the normalizer over split output.
- [Gapless playback] → one `AudioContext` timeline across sentences; a test that the second sentence's
  first chunk starts at the first's end.
- [Echo cancellation measured on one Mac, one volume] → if an installation sees false barge-in, the
  owner can turn off hands-free; a wider battery belongs to the pre-pilot metrics task.
- [Colleagues' speech now also interrupts] → accepted for hands-free (meant for headsets / quiet places);
  transcript visible; no effects.
- [The local profile gains little] → stated in the proposal; prompt reading (≈ 3574 tokens) dominates.
  Closed with the spike data (owner decision, 2026-11-24), not with a browser run, so that the shared
  key-value configuration stays untouched: LM Studio, gemma-4-e4b warm, first `answer` character at
  911–1556 ms against the full answer at 2339–8271 ms; cold first call 4176 ms to the first character.
  Streaming moves the first audio to the first sentence; prompt reading still dominates the wait. STT
  and sherpa TTS are not measured on this profile.
- [A disconnected client still spends a model call] → same as an HTTP ask whose page closes; the turn is
  stored and billed, consistent with D8.
- [BREAKING socket protocol] → client and server ship in the same release; no external consumer.

## Migration Plan

No data migration. The socket protocol changes in one release (frontend and backend from the same
build). Order: spike → port + extractor → handler split → adapters → message builder → splitter and voice
service → gateway → frontend → measurement → packager mirror. Rollback: revert the change; the key-values
and switches are untouched, and turning both mode keys off still disables voice.
