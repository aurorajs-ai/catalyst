const mime = {
  getType: (_path: string): string | null => null,
  getExtension: (_type: string): string | null => null,
  define: (_typeMap: Record<string, string[]>): void => undefined,
};

export default mime;
export const getType = mime.getType;
export const getExtension = mime.getExtension;
export const define = mime.define;
