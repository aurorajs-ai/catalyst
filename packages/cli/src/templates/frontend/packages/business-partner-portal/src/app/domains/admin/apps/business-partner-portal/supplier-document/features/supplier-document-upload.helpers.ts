/** Formats the back-office upload dialog accepts. The backend allowlist is wider (shared with the portal). */
const ACCEPTED_MIMETYPES: readonly string[] = ['application/pdf', 'image/jpeg', 'image/png'];
const ACCEPTED_EXTENSIONS: readonly string[] = ['.pdf', '.jpg', '.jpeg', '.png'];

/** Value for the `accept` attribute of the file input. */
export const SUPPLIER_DOCUMENT_UPLOAD_ACCEPT = [...ACCEPTED_EXTENSIONS, ...ACCEPTED_MIMETYPES].join(
  ',',
);

// Only the mimetype decides, never the extension: a file the browser reports without a type is
// sent as `application/octet-stream`, which the backend allowlist always rejects.
const isAcceptedFile = (file: File): boolean => ACCEPTED_MIMETYPES.includes(file.type);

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
