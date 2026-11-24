# `@app/tools/sherpa` — local speech adapters

Offline implementations of the two voice ports (`TOOLS_ASSISTANT_STT`, `TOOLS_ASSISTANT_TTS`) over
`sherpa-onnx-node` 2.0.2. Never re-exported by the `tools` barrels: only `@config/tools-assistant/`
may import this barrel, so a project that binds other adapters never loads the native binding.

## Adapters

| Class                            | Port | Engine                                       | Model                                |
| -------------------------------- | ---- | -------------------------------------------- | ------------------------------------ |
| `ToolsSherpaSpeechToTextService` | STT  | `OfflineRecognizer`, `decodeAsync`           | Whisper `large-v3-turbo` int8 (MIT)  |
| `ToolsSherpaTextToSpeechService` | TTS  | `OfflineTts`, `generateAsync` + `onProgress` | `vits-coqui-es-css10` (BSD-3-Clause) |

Both create their engine on the first real request and reuse it (a failed load is not kept). An
empty phrase or an empty text loads nothing.

## Environment

| Variable                              | Directory holding                                                        |
| ------------------------------------- | ------------------------------------------------------------------------ |
| `TOOLS_ASSISTANT_LOCAL_STT_MODEL_DIR` | `turbo-encoder.int8.onnx`, `turbo-decoder.int8.onnx`, `turbo-tokens.txt` |
| `TOOLS_ASSISTANT_LOCAL_TTS_MODEL_DIR` | `model.onnx`, `tokens.txt`                                               |

Read when the engine is first needed, never at boot. An unset variable fails the call as a voice
error that names it. The models live outside the repository (about 1.5 GB and 145 MB).

## Native library path (measured, not assumed)

- darwin-arm64 (M3 Max, Node 26.8.1): `DYLD_LIBRARY_PATH` is NOT needed. The addon
  (`sherpa-onnx.node`) carries an `@loader_path` rpath and the `.dylib` files sit beside it.
  Verified with no `DYLD_LIBRARY_PATH` or `LD_LIBRARY_PATH` set.
- The `sherpa-onnx-node` README (2.0.2) says nothing about `DYLD_LIBRARY_PATH` or `LD_LIBRARY_PATH`;
  it only links to the upstream examples. The design note that cites the README for these variables
  is not backed by it.
- Linux: NOT measured. The first Linux deployment must verify that the platform package
  (`sherpa-onnx-linux-x64` / `-arm64`) loads, and record here whether a variable is needed.

## Behavior the adapters own

- STT: sherpa 2.x truncates the transcript at `max_tokens_per_second = 6`; every stream sets it
  to 15. The language of the phrase is set per stream (`language` option, measured to switch the
  output).
- TTS: the voice is Spanish only and `lang` selects nothing. Its native rate is 22 050 Hz and the
  adapter resamples to the port's 24 kHz. The character frontend silently drops every character
  outside `tokens.txt`, so the text is normalized first (`toolsSherpaNormalizeSpanishText`):
  integers, decimals, `%`, `€` and clock times are spelled in Spanish and any character outside the
  token set is removed. Known limit: an acronym is read as a word (measured: "IVA" came back as
  "BAH").

## Changing the voice (measured in T-440, 2026-11-23)

- sherpa-onnx 2.x removed espeak-ng (upstream PR #4055, "GPL-free"). `vits.dataDir` is ignored, so
  every Piper or mimic3 voice loads but `generateAsync` fails with "TTS generation produced no
  audio". Such a voice needs an external G2P that passes `GenerationConfig.phonemeCodepoints` (one
  codepoint array per sentence; sherpa adds BOS, EOS and padding itself).
- Only character voices work as-is with this adapter. Of the Spanish ones in the sherpa-onnx
  catalog, `vits-mms-spa` is CC-BY-NC 4.0 (no commercial use) and has no punctuation tokens.
- The owner listened to every Spanish voice of the catalog (Piper voices phonemized with espeak-ng
  outside sherpa) and kept `vits-coqui-es-css10`.
