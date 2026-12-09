// `sherpa-onnx-node` ships no type declarations: only the parts the adapters call are described.
export interface ToolsSherpaOfflineStream {
  acceptWaveform(waveform: { sampleRate: number; samples: Float32Array }): void;
  setOption(key: string, value: string): void;
}

export interface ToolsSherpaOfflineRecognizer {
  createStream(): ToolsSherpaOfflineStream;
  decodeAsync(stream: ToolsSherpaOfflineStream): Promise<{ text: string }>;
}

export interface ToolsSherpaTtsChunk {
  samples: Float32Array;
  progress: number;
}

export interface ToolsSherpaOfflineTts {
  readonly sampleRate: number;
  generateAsync(request: {
    text: string;
    sid: number;
    speed: number;
    /** Returning `0` or `false` stops the generation. */
    onProgress: (chunk: ToolsSherpaTtsChunk) => number | boolean | void;
  }): Promise<unknown>;
}

export interface ToolsSherpaLinearResampler {
  resample(samples: Float32Array): Float32Array;
}

export interface ToolsSherpaNativeBinding {
  OfflineRecognizer: { createAsync(config: unknown): Promise<ToolsSherpaOfflineRecognizer> };
  OfflineTts: { createAsync(config: unknown): Promise<ToolsSherpaOfflineTts> };
  LinearResampler: new (inputRate: number, outputRate: number) => ToolsSherpaLinearResampler;
}
