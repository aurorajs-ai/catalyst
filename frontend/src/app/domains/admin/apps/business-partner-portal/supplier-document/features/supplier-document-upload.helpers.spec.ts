import {
  SUPPLIER_DOCUMENT_UPLOAD_ACCEPT,
  partitionSupplierDocumentUploadFiles,
} from './supplier-document-upload.helpers';

const file = (name: string, type = '') => new File(['x'], name, { type });

describe('partitionSupplierDocumentUploadFiles', () => {
  it('accepts PDF, JPEG and PNG by mimetype and rejects every other format', () => {
    const pdf = file('a.pdf', 'application/pdf');
    const jpg = file('b.jpg', 'image/jpeg');
    const png = file('c.png', 'image/png');
    const doc = file(
      'd.docx',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    );
    const gif = file('e.gif', 'image/gif');

    const { accepted, rejected } = partitionSupplierDocumentUploadFiles([pdf, jpg, png, doc, gif]);

    expect(accepted).toEqual([pdf, jpg, png]);
    expect(rejected).toEqual([doc, gif]);
  });

  it('falls back to the extension, case-insensitively, when the browser reports no mimetype', () => {
    const upperPdf = file('SCAN.PDF');
    const jpeg = file('photo.jpeg');
    const txt = file('notes.txt');

    const { accepted, rejected } = partitionSupplierDocumentUploadFiles([upperPdf, jpeg, txt]);

    expect(accepted).toEqual([upperPdf, jpeg]);
    expect(rejected).toEqual([txt]);
  });

  it('rejects a file whose declared mimetype is not allowed even if its extension is', () => {
    const disguised = file('invoice.pdf', 'text/html');

    expect(partitionSupplierDocumentUploadFiles([disguised]).rejected).toEqual([disguised]);
  });

  it('exposes an accept attribute covering the three formats', () => {
    expect(SUPPLIER_DOCUMENT_UPLOAD_ACCEPT).toContain('.pdf');
    expect(SUPPLIER_DOCUMENT_UPLOAD_ACCEPT).toContain('.png');
    expect(SUPPLIER_DOCUMENT_UPLOAD_ACCEPT).toContain('image/jpeg');
  });
});
