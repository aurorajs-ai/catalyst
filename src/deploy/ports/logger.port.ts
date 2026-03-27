export interface Spinner {
  fail(text: string): void;
  succeed(text: string): void;
  warn(text: string): void;
}

export interface LoggerPort {
  error(message: string): void;
  header(title: string): void;
  info(message: string): void;
  logError(context: string, error: unknown): void;
  logFilePath: string;
  step(label: string): Spinner;
  success(message: string): void;
  warn(message: string): void;
}
