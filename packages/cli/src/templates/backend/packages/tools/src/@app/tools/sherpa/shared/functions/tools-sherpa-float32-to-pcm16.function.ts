/** Float samples in [-1, 1] as PCM16 little-endian bytes; values outside the range are clamped. */
export function toolsSherpaFloat32ToPcm16(samples: Float32Array): Uint8Array {
  const bytes = new Uint8Array(samples.length * 2);
  const view = new DataView(bytes.buffer);

  samples.forEach((sample, index) => {
    view.setInt16(index * 2, Math.max(-32768, Math.min(32767, Math.round(sample * 32768))), true);
  });
  return bytes;
}
