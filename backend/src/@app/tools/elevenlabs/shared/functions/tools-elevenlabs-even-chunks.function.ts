/**
 * Re-cuts a PCM16 byte stream so every chunk has an even length: the transport splits anywhere,
 * so a 16-bit sample can straddle two chunks. The odd trailing byte rides into the next chunk;
 * one left at the end of the stream is half a sample and is dropped.
 */
export async function* toolsElevenLabsEvenChunks(
  source: AsyncIterable<Uint8Array>,
): AsyncGenerator<Uint8Array> {
  let carry: Uint8Array | undefined;

  for await (const chunk of source) {
    let bytes = chunk;
    if (carry) {
      bytes = new Uint8Array(carry.byteLength + chunk.byteLength);
      bytes.set(carry, 0);
      bytes.set(chunk, carry.byteLength);
    }

    const evenLength = bytes.byteLength - (bytes.byteLength % 2);
    carry = evenLength < bytes.byteLength ? bytes.subarray(evenLength) : undefined;
    if (evenLength > 0) {
      yield bytes.subarray(0, evenLength);
    }
  }
}
