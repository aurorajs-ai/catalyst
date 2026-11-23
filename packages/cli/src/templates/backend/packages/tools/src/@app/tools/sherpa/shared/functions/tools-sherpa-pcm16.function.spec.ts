import { toolsSherpaFloat32ToPcm16 } from './tools-sherpa-float32-to-pcm16.function.js';
import { toolsSherpaPcm16ToFloat32 } from './tools-sherpa-pcm16-to-float32.function.js';

const int16 = (bytes: Uint8Array): number[] => {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return Array.from({ length: bytes.byteLength / 2 }, (_, i) => view.getInt16(i * 2, true));
};

describe('PCM16 conversions', () => {
  it('writes float samples as little-endian PCM16, clamping what overflows', () => {
    const bytes = toolsSherpaFloat32ToPcm16(Float32Array.from([0, 0.5, -0.5, 1, -1, 2]));

    expect(bytes.byteLength).toBe(12);
    expect(int16(bytes)).toEqual([0, 16384, -16384, 32767, -32768, 32767]);
  });

  it('reads little-endian PCM16 as floats in [-1, 1)', () => {
    const source = new Uint8Array(4);
    const view = new DataView(source.buffer);
    view.setInt16(0, 16384, true);
    view.setInt16(2, -32768, true);

    expect(Array.from(toolsSherpaPcm16ToFloat32(source))).toEqual([0.5, -1]);
  });

  it('reads a view that does not start at the beginning of its buffer', () => {
    const backing = new Uint8Array(6);
    new DataView(backing.buffer).setInt16(2, 16384, true);

    expect(Array.from(toolsSherpaPcm16ToFloat32(backing.subarray(2, 4)))).toEqual([0.5]);
  });

  it('round-trips every PCM16 sample exactly', () => {
    const samples = Int16Array.from([0, 1, -1, 12345, -12345, 32767, -32768]);
    const bytes = new Uint8Array(samples.buffer.slice(0));

    expect(Array.from(toolsSherpaFloat32ToPcm16(toolsSherpaPcm16ToFloat32(bytes)))).toEqual(
      Array.from(bytes),
    );
  });
});
