import { Readable } from 'node:stream';

// The ssh2 maximum WRITE payload against OpenSSH (256 KiB packet minus 2 KiB overhead): one piece is
// one packet, so slicing costs no extra round trip. Owner's trade-off: the server must accept one
// piece per window (about 13 KB/s with the default 20 s); a smaller piece gives a finer window but
// multiplies the round trips of every upload.
const PIECE_BYTES = 254 * 1024;

/**
 * One inactivity window for the requests of a single SFTP connection: it measures seconds WITHOUT a
 * server response, not total duration. `run` fails a request that does not settle within the window;
 * `watch` restarts the window each time the consumer pulls more content, so a large upload
 * the server keeps accepting never expires while a stalled one does. On expiry `onExpire` ends the client (pending
 * requests reject and the socket closes) and every later `run` rejects at once, so a cleanup on the
 * dead client cannot wait either.
 */
export class InactivityGuard {
  private restart: () => void = () => undefined;
  private expired = false;

  constructor(
    private readonly windowMs: number,
    private readonly onExpire: () => void,
    private readonly createError: () => Error,
  ) {}

  get hasExpired(): boolean {
    return this.expired;
  }

  run<T>(request: Promise<T>): Promise<T> {
    if (this.expired) {
      // The request was already started on a dead client: swallow its late rejection.
      request.catch(() => undefined);
      return Promise.reject(this.createError());
    }

    return new Promise<T>((resolve, reject) => {
      // Local to this request: the settle callbacks of a finished request run after the next one
      // has started, and must not clear its timer.
      let timer: NodeJS.Timeout | undefined;
      const expire = (): void => {
        this.expired = true;
        this.onExpire();
        reject(this.createError());
      };
      const restart = (): void => {
        clearTimeout(timer);
        timer = setTimeout(expire, this.windowMs);
      };
      this.restart = restart;
      restart();

      request.then(resolve, reject).finally(() => {
        clearTimeout(timer);
        if (this.restart === restart) this.restart = () => undefined;
      });
    });
  }

  /**
   * Re-emits `source` in pieces of at most `PIECE_BYTES` and counts every `_read` as progress. A
   * consumer under backpressure (the ssh2 write stream, which drains only when the server acks a
   * packet) calls `_read` only after the server accepted the earlier data, so the window measures
   * what the server took, not what the source produced. Streaming: one source chunk at a time.
   */
  watch(source: Readable): Readable {
    const iterator = source[Symbol.asyncIterator]() as AsyncIterator<Buffer | string>;
    let rest = Buffer.alloc(0);

    const output = new Readable({
      // Minimal read-ahead: a `_read` then means the consumer has taken the previous piece.
      highWaterMark: 1,
      read: () => {
        this.restart();
        if (rest.length > 0) {
          output.push(takePiece());
          return;
        }
        iterator.next().then(
          ({ done, value }) => {
            if (done) {
              output.push(null);
              return;
            }
            rest = Buffer.from(value);
            output.push(rest.length > 0 ? takePiece() : Buffer.alloc(0));
          },
          (error: unknown) => output.destroy(error as Error),
        );
      },
      destroy: (error, callback) => {
        void Promise.resolve(iterator.return?.()).catch(() => undefined);
        callback(error);
      },
    });

    const takePiece = (): Buffer => {
      const piece = rest.subarray(0, PIECE_BYTES);
      rest = rest.subarray(PIECE_BYTES);
      return piece;
    };

    return output;
  }
}
