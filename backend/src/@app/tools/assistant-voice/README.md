# assistant-voice

The speech ports of the help-center assistant: audio in, transcript out (`TOOLS_ASSISTANT_STT`) and
text in, audio out (`TOOLS_ASSISTANT_TTS`). Neutral types only; a provider binds each token in
`@config/tools-assistant/`, one adapter per piece per installation.

## What belongs here

- The two ports and their neutral types (`domain/`): one whole phrase in (PCM16 LE mono 16 kHz), a
  final transcript out; text in, a stream of PCM16 LE mono 24 kHz chunks out.
- `ToolsAssistantVoiceError`, the only error an adapter lets out.
- The voice service (`ToolsAssistantVoiceService`): `transcribe`, and `runTurn`, the whole voice
  turn. `runTurn` takes the phrase with its ask context, the principal (from the token, never the
  payload), a sink (`ToolsAssistantVoiceTurnSink`: transcript, audio, audio end, and `turn`, a
  `ToolsAssistantVoiceTurn` = the stored result plus the question) and an `AbortSignal`.
- The sentence splitter (`toolsAssistantSplitSentences`, stateful, one per answer).
- The contract battery (`domain/testing/`).

## The voice turn

`runTurn`: speech to text, then the transcript is reported before anything else (an empty transcript
ends the turn there); manual search with the route of the phrase and the permissions of the
principal; `ToolsAskAssistantAssistantUsageHandler.prepare` with the voice channel (same validation
and quota as a typed question); `TOOLS_ASSISTANT_MODEL.askStream`; the `answer` deltas go through
the splitter and each sentence is one `TOOLS_ASSISTANT_TTS.synthesize` call, in order, while the
model keeps streaming; on the complete answer, `finish` records the usage, filters and stores the
turn, and the sink gets `turn` last.

- Streaming: the first audio starts at the first sentence, not at the end of the model answer.
- Cancel (`signal` aborted: barge-in or disconnect): the speech stops between chunks and the voice
  stream is closed; no audio end is sent. The model call still finishes and the turn is stored
  whole.
- Failures: a refusal of the ask, a model failure (`recordFailure` bills the usage it carries) or a
  failure to store the turn are thrown to the transport. A failure of the voice stops the speech,
  the audio end is still sent once and the turn is still stored and delivered; then the failure is
  thrown too, so the user is told why the audio stopped (`voice:error` `VOICE_FAILED` after
  `voice:turn`). A cancelled speech is not a failure.
- The server speaks only the `answer` its own model call produced. No text and no turn id are
  accepted from the client.

## What does not belong here

- Provider SDKs or types: they live in `@app/tools/<provider>/` and are never re-exported by the
  `tools` core barrels or by `assistant-voice`'s own barrel.
- Quota or metering logic of its own (the shared ask steps own it), operations or confirmations, and
  any path that speaks text the client sent.

## Contract battery

A port with more than one adapter exports `describe<Port>Contract(factory)` from `domain/testing/`;
each adapter spec calls it with its transport faked. The `factory` receives a scenario (what the
faked transport does) and returns the adapter. It runs in the normal CI suite.

```ts
describeSpeechToTextContract((scenario) => new MyAdapter(fakeTransportFor(scenario)));
describeTextToSpeechContract((scenario) => new MyAdapter(fakeTransportFor(scenario)));
```

- Belongs: behavior any adapter must honor with a faked transport: format accepted, empty input,
  error mapping without provider text, configuration errors, even-length PCM16 chunks.
- Does not belong: calls to a real provider, quality or latency scoring, provider-specific cases.
  Those stay in the adapter's own spec.
- A new speech adapter passes the battery before it is bound.
- `domain/testing/` imports vitest: never import it from production code. `*ContractCases(factory)`
  returns the cases as data so a meta-spec can prove the battery fails for a broken adapter
  (`voice-contract.spec.ts`); add a defect there when a case is added.
