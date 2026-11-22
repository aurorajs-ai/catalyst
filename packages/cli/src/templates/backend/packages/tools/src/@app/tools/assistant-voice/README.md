# assistant-voice

The speech ports of the help-center assistant: audio in, transcript out (`TOOLS_ASSISTANT_STT`) and
text in, audio out (`TOOLS_ASSISTANT_TTS`). Neutral types only; a provider binds each token in
`@config/tools-assistant/`, one adapter per piece per installation.

## What belongs here

- The two ports and their neutral types (`domain/`): one whole phrase in (PCM16 LE mono 16 kHz), a
  final transcript out; text in, a stream of PCM16 LE mono 24 kHz chunks out.
- `ToolsAssistantVoiceError`, the only error an adapter lets out.
- The voice service (transcribe, speak a stored turn).
- The contract battery (`domain/testing/`).

## What does not belong here

- Provider SDKs or types: they live in `@app/tools/<provider>/` and are never re-exported by the
  `tools` core barrels or by `assistant-voice`'s own barrel.
- Anything that asks the model or writes data, quota or metering logic, operations or confirmations.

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
