# Proposal

## Why

The help-center assistant is text only. People who work with their hands busy (warehouse, shop floor)
or who simply prefer to speak cannot use it, and some installations cannot send voice or questions to a
cloud provider at all. PRD doc-16 asks for a voice channel with two provider profiles — a cloud
service (ElevenLabs + Anthropic) and a fully local one — behind neutral ports. Backlog task T-433 carries
the scope agreed with the owner on 2026-11-22: phase F1 (voice channel, service profile) and phase F2
(spike + local adapters on the Mac).

## What Changes

**F1 — Voice channel, service profile.**

- **Manual activation, like Claude Desktop for Mac voice mode.** A sound-wave button in the chat opens
  a voice session; a hands-free session stays open until the user clicks the session pill (no wake word, no auto-close by silence).
  Two listening modes: **push-to-talk** (hold to speak; one exchange per hold, the session closes by itself) and **hands-free** (continuous; the browser VAD —
  voice activity detection, the piece that decides when a person starts and stops speaking — sends each
  phrase at its natural pause).
- **Two independent key-values decide the modes**: `tools.assistant.isPushToTalkEnabled` and
  `tools.assistant.isHandsFreeEnabled`. Both true → the user picks the mode; one true → the button opens
  that mode; both false → no voice button. The configuration declares; the framework infers nothing.
- **Voice changes the form of input and output, never the capabilities.** Voice reuses the existing
  text channel unchanged: the client still orchestrates the ask (`manualSearch`, form and screen
  snapshots, `askAssistantAssistantUsageMutation`, `pushAnswer`). There is no new ask path and no
  server-side orchestration. Voice adds a dedicated flow only at the two edges:
  - **Input**: audio → gateway speech-to-text → final transcript → client. The client shows the
    transcript, then sends it through the current text path (same defenses, quota and stored turn).
  - **Output**: client → `voice:speak { turnId }` → the gateway reads that stored turn, filtered by id
    AND by the token's account → text-to-speech of `answer` only → audio.

  Citations and actions stay chat buttons. The assistant still never saves, submits, creates, edits or
  deletes.
- **Two new neutral backend ports**, `TOOLS_ASSISTANT_STT` (speech to text: one phrase of PCM16 mono
  16 kHz in, its final transcript out) and `TOOLS_ASSISTANT_TTS` (text to speech: text in, PCM16 mono
  24 kHz chunks out), each bound in the composition root `@config/tools-assistant/` like
  `TOOLS_ASSISTANT_MODEL` today. Mixing providers per piece is a binding, not a switch.
- **ElevenLabs adapters**: Scribe realtime for STT and `eleven_flash_v2_5` HTTP streaming for TTS; key
  in the environment (`ELEVENLABS_API_KEY`), voice in key-value (`tools.assistant.voiceId`).
- **A Socket.IO gateway** (`/tools-assistant-voice`) authenticates the handshake like the production
  dashboard gateway and additionally requires `tools.assistant.ask` (no new permission).
- **Frontend**: microphone capture, `@ricky0123/vad-web`, combined wave/send button (click = hands-free, hold = push-to-talk) that becomes a session pill (Cancel / Stop) with a live microphone level indicator, phase
  shown in the text area placeholder, visible transcript, PCM playback.

**F2 — Spike + local adapters on the Mac.**

- A time-boxed spike on the M3 Max decides, by measurement, the local Spanish TTS voice, whether LM
  Studio returns the handler's JSON with a local Spanish model, and Whisper `large-v3-turbo` latency.
- **Local adapters**: `sherpa-onnx-node` in process for STT (Whisper) and TTS, and an
  OpenAI-compatible adapter of the existing `TOOLS_ASSISTANT_MODEL` port (LM Studio, also llama-server).
  The provider-neutral prompt and answer parsing move out of the Anthropic folder so both model
  adapters share them.
- The whole voice turn runs fully offline on the Mac when the three ports are bound locally.

**Resolved clashes between the PRD and the code (owner decisions, 2026-11-22).**

- PRD «operations with effects already require programmatic confirmation»: **false**. No such
  confirmation exists and the assistant has no side-effect path (BR-TOOLS-ASSISTANT-USAGE-004, -005,
  -006). Voice keeps that; operations with effects and their confirmation are a separate future change.
- PRD «microservices over NATS, Python services»: **not the stack**. One NestJS backend, no
  `@nestjs/microservices`, no NATS, no Python. Local models run in process or behind a local HTTP
  server.
- PRD «Angular 21, `au-*` components»: the frontend is Angular 22 with Spartan (`hlm-*`); the backend
  is NestJS 12.

**Out of scope (follow-ups).**

- Operations with effects + programmatic confirmation + speaker verification (ECAPA): their own
  change. Recorded constraint: a spoken «yes» is untrusted STT input and never counts as a
  confirmation without a deterministic validation in code.
- Wake word «Aurora» (openWakeWord): its own change, starting with a licensing review and a Spanish
  proof.
- Metrics (per-stage latency, audio minutes, characters synthesized) and the comparative Spanish audio
  battery: a later task that MUST be done before the pilot with real users.
- Relevance classifier: deferred until a pilot shows false activations.
- Local NVIDIA/CUDA server: deferred until a customer needs it.
- ElevenLabs audio tags; streaming the model answer (only if latency measured in F1 demands it).

## Capabilities

### New Capabilities

- `tools-assistant-voice`: the voice channel of the assistant — session and listening modes declared by
  key-value, phrase transcription shown before it is asked, spoken answers, the neutral speech ports
  and their per-piece binding, the socket transport and its authorization.

### Modified Capabilities

- `user-manual-assistant`: the model port gains a second adapter (OpenAI-compatible local server) that
  reads its server URL from the environment instead of a credential; the prompt and answer contract are
  shared by every adapter; the contract suite calls the port, so every adapter can pass it.

## Processes affected

None. Voice lives inside the chat widget: no screen is added, removed or reordered, and
`tools.set-up-custom-field` keeps its steps.

## Business rules affected

- BR-TOOLS-ASSISTANT-USAGE-001 — mantiene (a transcribed question is billed and refused by quota exactly
  like a typed one; speech provider calls consume no model tokens and are measured by the later metrics
  task).
- BR-TOOLS-ASSISTANT-USAGE-003 — mantiene (a spoken question enters the window as its transcript, like
  any question).
- BR-TOOLS-ASSISTANT-USAGE-004 — mantiene (voice adds no capability: actions are still only offered,
  never executed by speech, and nothing is submitted or saved).
- BR-TOOLS-ASSISTANT-USAGE-005 — mantiene (the form snapshot, its masking and its writes do not change;
  a spoken request to write a field goes through the same filter).
- BR-TOOLS-ASSISTANT-USAGE-006 — mantiene (the screen context travels with the spoken question as with a
  typed one; only its renderer may move to the shared prompt in F2, a path update in `Implementa`).
- BR-TOOLS-ASSISTANT-CONVERSATION-001 — mantiene (speaking an answer reads only the token account's own
  turn internally, like the conversation window; the turn read API and its permission are untouched).
- BR-TOOLS-ASSISTANT-USAGE-POLICY-001 — mantiene (the account limit applies to spoken questions as to
  typed ones).

### Nuevas

- en `tools/assistant-usage` — El canal de voz solo se ofrece con el asistente encendido y al menos un
  modo de escucha activado; el chat ofrece exactamente los modos activados (pulsar para hablar, manos
  libres) y el audio solo se envía al servidor mientras hay una sesión de voz abierta. La sesión se abre
  con el botón de voz; en manos libres dura hasta que el usuario pulsa Detener, y en pulsar para hablar
  dura un solo intercambio. También se cierra cuando el chat se pliega, se oculta o deja la página.
- en `tools/assistant-usage` — La transcripción de una frase se muestra al usuario antes de preguntarse
  y se pregunta por el mismo camino que una pregunta escrita (mismas defensas, misma cuota, mismo turno
  guardado); la voz cambia solo la forma de entrada y salida y no añade ninguna capacidad: el asistente
  sigue sin guardar, enviar, crear, editar ni borrar.
- en `tools/assistant-usage` — El asistente solo pronuncia la respuesta de un turno guardado de la
  cuenta del token; las citas y las acciones siguen siendo botones del chat y nunca se pronuncian ni se
  ejecutan por voz.

## Harness rules applicable

- HR-FLOWS-001 — COMPLY: the gateway is a hand-written flow under `@api/tools/assistant-voice/` with a
  barrel exporting a `ToolsAssistantVoiceGateways` array spread by `tools.module.ts`, the shape the
  production dashboard gateway already uses; no dedicated `<flow>.module.ts`.
- HR-BARRELS-002 — COMPLY: no `@bridges` module is added; every provider submodule has its own barrel,
  never re-exported by the `tools` core barrels, and only `@config/tools-assistant/` imports the wired
  ones.
- HR-BARRELS-005 — COMPLY: consumers import the new modules and the authentication pieces through
  barrels or public sub-barrels (`@aurora/modules/authentication/domain/ports`, as the dashboard
  gateway does).
- HR-CODEGEN-001 — COMPLY: the generated files touched (`tools.module.ts`, `tools.seed.ts`, the status
  handler, resolver and GraphQL fragment) are edited inside their customization regions; no parallel
  module.
- HR-PERSISTENCE-001 — COMPLY: the change adds no write handler and no table; the only persisted data
  is the existing turn, written by the existing handler.
- HR-ACL-001 — COMPLY: provider payloads (Scribe events, OpenAI-compatible answers, sherpa results) are
  narrowed with type guards; no double cast.
- HR-PORTS-001 — COMPLY: nothing is added to `@aurora`; the gateway only consumes the existing
  authentication ports. The new ports are the `tools` BC's own, bound at `@config/tools-assistant/`.
- HR-BRIDGES-004 — COMPLY: every new dependency stays inside `tools` (voice → ask handler, conversation
  turns, key-value service); no cross-BC behavioral dependency, so nothing goes to `@bridges/`.
- HR-MODGRAPH-001 — COMPLY: the gateway imports only the leaf sub-barrels of
  `@aurora/modules/authentication` (`domain/ports`, `domain/errors`, `infrastructure/strategies`), never
  its root barrel.

## Impact

- **Backend (`tools`)**: new `@app/tools/assistant-voice/` (ports, voice service), provider submodules
  `@app/tools/elevenlabs/` (F1), `@app/tools/sherpa/` and `@app/tools/openai-compatible/` (F2), new
  `@api/tools/assistant-voice/` (gateway), `@config/tools-assistant/tools-assistant.providers.ts`
  (three bindings), `tools.seed.ts` (three key-values), the assistant status (two additive fields), and
  in F2 the move of the neutral prompt/parser out of `@app/tools/anthropic/shared/`.
- **Frontend (`tools` assistant)**: `frontend/src/app/domains/admin/apps/tools/assistant/` (voice
  service, socket client, VAD, playback, chat controls and states, i18n keys) and `angular.json` assets
  for vad-web and onnxruntime-web.
- **Dependencies**: backend `@elevenlabs/elevenlabs-js` 2.79.0 (MIT), F2 `sherpa-onnx-node` 2.0.2
  (Apache-2.0, native per-platform packages); frontend `@ricky0123/vad-web` 0.0.31 (ISC),
  `onnxruntime-web` (MIT). `openai` is already a backend dependency, unused today.
- **Environment**: `ELEVENLABS_API_KEY`; in F2 `TOOLS_ASSISTANT_LOCAL_MODEL_URL` and the local model file
  paths. The `tools` package manifest (`blueprint/packages/tools.yaml`) declares the new variables.
- **GraphQL contract**: additive (two fields on the assistant status).
- **Packager mirror**: the `tools` package trees are regenerated by `node scripts/packager/publish.mjs`.
- **Docs**: the assistant manual chapter (`docs/manual/{es,en}/04-asistente.md`), `blueprint/tools/CONTEXT.md`
  and the `catalyst-tools` skill (voice keys and ports), followed by the skill-registry sync.
- **Privacy**: ElevenLabs retains audio by default (zero retention is enterprise-only): a person with
  legal authority validates GDPR compliance before the pilot.
