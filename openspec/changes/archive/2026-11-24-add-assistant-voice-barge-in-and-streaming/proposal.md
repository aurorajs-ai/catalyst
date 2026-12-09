# Proposal

Backlog task: **T-438** (milestone m-34; depends on T-433.1 and T-433.2).

## Why

In hands-free the voice channel of the help-center assistant does not feel like a conversation: the
user cannot interrupt the assistant while it speaks, the spoken answer is written for reading (lists,
citations, tables) and the first audio waits for the whole model answer. Measured in T-433.1 (note
8.1): first audio 2.1–2.7 s after the phrase, of which the model takes 1.4–2.0 s. The owner asked to
get closer to the voice interaction of Claude.

## What Changes

- **Barge-in (talking over the assistant) in hands-free.** The VAD (voice activity detection, the
  browser piece that decides when a person starts and stops speaking) stays on while the assistant
  processes and speaks. When it confirms real speech (`onSpeechRealStart`), the chat stops playback at
  once and tells the server to cancel the speech of the current turn; the new phrase is sent when it
  ends and is processed after the previous turn is stored. A throwaway prototype measured that Chrome
  echo cancellation removes Web Audio playback from the microphone (MacBook speakers, no headset): with
  echo cancellation on and the user silent, zero speech starts over 28 s of playback; with the user
  talking over it, speech confirmed 1.99 s after the prompt. Push-to-talk keeps its behavior.
- **Answers for the ear.** A question asked by voice carries its channel. For the voice channel the
  model writes `answer` to be heard: short, no lists, no tables, no citations read aloud, spoken tone.
  The chat shows that same text; citations and actions remain chat buttons. Typed questions are
  unchanged. The voice instruction travels outside the fixed system prompt, so the cacheable prefix
  stays identical for both channels.
- **Server-orchestrated voice turn with streaming and speech sentence by sentence.** The socket
  `/tools-assistant-voice` now runs the whole turn: phrase → speech to text → transcript to the client
  → manual search → model call in streaming mode → incremental extraction of `answer` → sentence
  splitter → text to speech per sentence → audio chunks to the client; when the answer completes, the
  same deterministic validation as the chat, the quota record and the stored turn, which the server
  emits so the chat renders it. The phrase carries the context a typed question sends today
  (conversation id, route, form snapshot, screen snapshot, language).
  - **BREAKING (socket protocol, client and server ship together):** `voice:speak { turnId }` is
    removed; `voice:phrase` gains the ask context; new messages `voice:cancel-speech` (in) and
    `voice:turn` (out).
  - The ask logic is shared, not duplicated: the GraphQL/REST ask and the voice turn call the same
    prepare and finish steps of the ask handler.
  - The model port gains a streaming method, implemented by the Anthropic and the OpenAI-compatible
    adapters. Whether each provider streams strict structured output is unverified: a measured spike
    per adapter comes first.
- **An interrupted turn is complete in the chat.** Barge-in cuts only the audio (client playback and
  the server speech of that turn). The model call finishes, the turn is stored whole, the chat shows
  the full answer and the next question has it as context.
- **Measured gain.** Time to first audio is measured before and after, with the method of T-433.1
  note 8.1. The expected gain is mostly on the service profile: on the local profile the time to first
  token is dominated by reading the prompt (≈ 3574 input tokens, T-433.2 note 12.2).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `tools-assistant-voice`: hands-free listens while the assistant speaks and the user's speech
  interrupts it; the server orchestrates the voice turn over the socket and streams the answer
  sentence by sentence; the spoken answer is the answer the server's own model call produced for the
  turn, never a turn id or text sent by the client; the voice channel asks the model for an answer
  written for the ear.
- `user-manual-assistant`: the neutral model port offers a streaming call that yields the answer text
  as it is generated and ends with the same parsed answer and token usage; every adapter implements it.

## Processes affected

None. Voice lives inside the chat widget: no screen is added, removed or reordered, and
`tools.set-up-custom-field` keeps its steps.

## Business rules affected

- mantiene BR-TOOLS-ASSISTANT-USAGE-001 — the voice turn records the usage of its model call in the
  shared finish step, also when barge-in cut its audio; a refused quota stops the turn before the
  model.
- mantiene BR-TOOLS-ASSISTANT-USAGE-003 — the voice turn reads the same window of previous turns; an
  interrupted turn is stored whole and enters the window like any other.
- mantiene BR-TOOLS-ASSISTANT-USAGE-004 — actions are still only offered as chat buttons; the voice
  turn filters them with the same shared step and never executes one.
- mantiene BR-TOOLS-ASSISTANT-USAGE-005 — the form snapshot travels with the phrase, is taken when the
  phrase is sent, is filtered by the same step and is never stored; form writes are applied by the
  chat against the form the phrase was sent from. `Implementa` paths are updated in place.
- mantiene BR-TOOLS-ASSISTANT-USAGE-006 — the screen context travels with the phrase and is validated
  before the quota by the same shared step. `Implementa` paths are updated in place.
- mantiene BR-TOOLS-ASSISTANT-CONVERSATION-001 — the turn read API and its permission are untouched.
- mantiene BR-TOOLS-ASSISTANT-USAGE-POLICY-001 — the account limit applies to the voice turn as to a
  typed question.
- deroga BR-TOOLS-ASSISTANT-USAGE-007 — its case 7 states that in hands-free the speech detected while
  processing or speaking is never sent; barge-in sends it. Replaced by a new rule with that case
  changed; every other case is kept.
- deroga BR-TOOLS-ASSISTANT-USAGE-008 — its statement says the server only transcribes and asks
  nothing, and the chat asks through `ToolsAssistantService.ask`; the server now asks. The guarantee
  it protects (transcript shown first, same defenses, same quota, same stored turn, no new
  capability) is kept by a new rule.
- deroga BR-TOOLS-ASSISTANT-USAGE-009 — the socket no longer speaks a stored turn by id; the server
  speaks only what its own model call produced. Replaced by a new rule.

### Nuevas

- en `tools/assistant-usage` — El canal de voz solo se ofrece con el asistente encendido y al menos un
  modo de escucha activado; el chat ofrece exactamente los modos activados y el audio solo sale del
  navegador mientras hay una sesión de voz abierta. En manos libres el VAD sigue escuchando mientras el
  asistente procesa y habla: la voz confirmada del usuario corta la reproducción y su frase se envía
  cuando termina, y se procesa después de guardarse el turno anterior. La sesión se cierra por gesto,
  por fin de intercambio o cuando el chat se pliega, se oculta o deja la página.
- en `tools/assistant-usage` — Una frase hablada se transcribe y la transcripción llega al chat antes
  de consultar el manual y al modelo; el servidor la pregunta con los mismos pasos compartidos que una
  pregunta escrita (mismas defensas, misma cuota, mismo turno guardado) y con el contexto que envía el
  chat. La voz cambia solo la forma de entrada y salida y no añade ninguna capacidad: el asistente
  sigue sin guardar, enviar, crear, editar ni borrar.
- en `tools/assistant-usage` — El servidor solo pronuncia el texto que produce su propia llamada al
  modelo para el turno de la cuenta del token; el socket nunca sintetiza texto enviado por el cliente.
  Las citas y las acciones nunca se pronuncian ni se ejecutan por voz, y la interrupción corta solo el
  audio: el turno se guarda completo.

## Harness rules applicable

- HR-FLOWS-001 — COMPLY: the ask stays one handler for every transport; GraphQL, REST and the voice
  gateway call its shared prepare and finish steps, and the gateway keeps its barrel-and-spread flow
  shape under `@api/tools/assistant-voice/`.
- HR-BARRELS-002 — COMPLY: the streaming method lives in the provider submodules
  (`@app/tools/anthropic/`, `@app/tools/openai-compatible/`); no SDK type enters the port or the
  `tools` core barrels; only `@config/tools-assistant/` imports the wired adapters.
- HR-BARRELS-005 — COMPLY: the voice service imports the ask handler, the manual search and the
  conversation pieces through their barrels or public sub-barrels.
- HR-CODEGEN-001 — COMPLY: generated files touched (the ask resolver/controller wiring, if any) are
  edited in place inside their customization regions; no parallel module.
- HR-PERSISTENCE-001 — COMPLY: no update handler is added; the only write is the existing turn
  creation, reused by the shared finish step.
- HR-ACL-001 — COMPLY: streamed provider events (Anthropic stream events, OpenAI-compatible chunks)
  and the new socket payloads are narrowed with type guards; no double cast.
- HR-PORTS-001 — COMPLY: the `tools` app consumes the framework's manual search (allowed direction);
  nothing app-coupled is added to `@aurora`, only the export of the existing `ManualSearchHandler`
  from `ManualModule`.
- HR-MODGRAPH-001 — COMPLY: the gateway keeps importing only the authentication leaf sub-barrels;
  `ManualModule` is reached through its own barrel, never the `@aurora/modules` root barrel.
- HR-BRIDGES-004 — COMPLY: every new dependency stays inside `tools` (voice → ask handler,
  conversation, key-value); the manual is framework, not another BC.

## Impact

- **Backend (`tools`)**: `@app/tools/assistant-usage/` (ask handler split into prepare and finish
  steps, streaming method on `TOOLS_ASSISTANT_MODEL`, channel in the model input, voice instruction in
  the shared message builder, incremental `answer` extractor and sentence splitter in `shared/`);
  `@app/tools/assistant-voice/` (voice turn orchestration in the voice service, `speak` by turn id
  removed); `@app/tools/anthropic/` and `@app/tools/openai-compatible/` (streaming adapters);
  `@api/tools/assistant-voice/` (gateway messages, cancel, error codes); `@app/tools/sherpa/` and
  `@app/tools/elevenlabs/` (per-sentence calls: no shape change expected, verified by tests);
  `@aurora/modules/manual/manual.module.ts` (export `ManualSearchHandler`).
- **Frontend (`tools` assistant)**: `tools-assistant-voice.service.ts` (VAD speech-start hook,
  barge-in, ask context in the phrase, gapless chained playback, one audio end per turn, stored turn
  rendered through `ToolsAssistantService`), `tools-assistant.service.ts` (accepts a turn produced by
  the voice channel and applies it with `pushAnswer`), i18n keys of the new error codes.
- **Protocol**: socket messages change (BREAKING inside one release; no external consumer). GraphQL
  and REST ask contracts unchanged.
- **Dependencies**: none new expected; the spike may show a partial-JSON parser is needed (decided in
  the spike, recorded in design.md).
- **Packager mirror**: the `tools` package trees are regenerated by `node scripts/packager/publish.mjs`.
- **Docs**: `docs/manual/{es,en}/04-asistente.md` (interrupting the assistant), `blueprint/tools/CONTEXT.md`,
  `backend/src/@app/tools/assistant-voice/README.md` and the `catalyst-tools` skill (Voice section),
  followed by the skill-registry sync.
