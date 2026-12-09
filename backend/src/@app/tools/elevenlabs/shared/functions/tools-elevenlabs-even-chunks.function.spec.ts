import { toolsElevenLabsEvenChunks } from './tools-elevenlabs-even-chunks.function.js';

async function* source(chunks: number[][]): AsyncGenerator<Uint8Array> {
  for (const chunk of chunks) yield Uint8Array.from(chunk);
}

async function collect(stream: AsyncIterable<Uint8Array>): Promise<number[][]> {
  const out: number[][] = [];
  for await (const chunk of stream) out.push(Array.from(chunk));
  return out;
}

describe('toolsElevenLabsEvenChunks', () => {
  it('carries an odd trailing byte into the next chunk', async () => {
    const out = await collect(toolsElevenLabsEvenChunks(source([[1, 2, 3], [4, 5, 6, 7], [8]])));

    expect(out).toEqual([
      [1, 2],
      [3, 4, 5, 6],
      [7, 8],
    ]);
  });

  it('never yields an empty chunk', async () => {
    const out = await collect(toolsElevenLabsEvenChunks(source([[1], [], [2]])));

    expect(out).toEqual([[1, 2]]);
  });

  it('drops a final unpaired byte: half a sample is not audio', async () => {
    const out = await collect(toolsElevenLabsEvenChunks(source([[1, 2], [3]])));

    expect(out).toEqual([[1, 2]]);
  });
});
