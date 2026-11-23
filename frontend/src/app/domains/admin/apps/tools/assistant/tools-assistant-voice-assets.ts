/** Folder, under the app base href, where the build serves the VAD and onnxruntime assets (no CDN). */
export const TOOLS_ASSISTANT_VAD_ASSET_FOLDER = 'vad';

/** Silero model handed to `MicVAD.new`; its file name is `silero_vad_<model>.onnx`. */
export const TOOLS_ASSISTANT_VAD_MODEL = 'v5';

/** Every file `MicVAD` and onnxruntime-web fetch at runtime from the folder above. */
export const TOOLS_ASSISTANT_VAD_ASSET_FILES: readonly string[] = [
  'vad.worklet.bundle.min.js',
  `silero_vad_${TOOLS_ASSISTANT_VAD_MODEL}.onnx`,
  'ort-wasm-simd-threaded.mjs',
  'ort-wasm-simd-threaded.wasm',
];
