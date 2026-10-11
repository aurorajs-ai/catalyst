/** Formats the back-office upload dialog accepts. The backend allowlist is wider (shared with the portal). */
const ACCEPTED_MIMETYPES: readonly string[] = ['application/pdf', 'image/jpeg', 'image/png'];
const ACCEPTED_EXTENSIONS: readonly string[] = ['.pdf', '.jpg', '.jpeg', '.png'];

/** Value for the `accept` attribute of the file input. */
export const SUPPLIER_DOCUMENT_UPLOAD_ACCEPT = [...ACCEPTED_EXTENSIONS, ...ACCEPTED_MIMETYPES].join(
  ',',
);

const hasAcceptedExtension = (name: string): boolean => {
  const lowerName = name.toLowerCase();
  return ACCEPTED_EXTENSIONS.some((extension) => lowerName.endsWith(extension));
};

// The mimetype wins when the browser reports one; the extension is only the fallback for the
// files it reports with an empty type (some OS/browser pairs do, e.g. for drag-and-drop).
const isAcceptedFile = (file: File): boolean =>
  file.type ? ACCEPTED_MIMETYPES.includes(file.type) : hasAcceptedExtension(file.name);

export function partitionSupplierDocumentUploadFiles(files: readonly File[]): {
  accepted: File[];
  rejected: File[];
} {
  const accepted: File[] = [];
  const rejected: File[] = [];
  for (const file of files) {
    (isAcceptedFile(file) ? accepted : rejected).push(file);
  }
  return { accepted, rejected };
}
