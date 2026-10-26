import type { Meta, StoryObj } from '../../story.types';
import { PdfViewer } from './pdf-viewer.component';

type Story = StoryObj<PdfViewer>;

/** Offline two-page PDF (300x200 pt, "Page 1" / "Page 2") so the stories need no network. */
const SAMPLE_PDF =
  'data:application/pdf;base64,JVBERi0xLjQKMSAwIG9iago8PCAvVHlwZSAvQ2F0YWxvZyAvUGFnZXMgMiAwIFIgPj4KZW5kb2JqCjIgMCBvYmoKPDwgL1R5cGUgL1BhZ2VzIC9LaWRzIFszIDAgUiA1IDAgUl0gL0NvdW50IDIgPj4KZW5kb2JqCjMgMCBvYmoKPDwgL1R5cGUgL1BhZ2UgL1BhcmVudCAyIDAgUiAvTWVkaWFCb3ggWzAgMCAzMDAgMjAwXSAvQ29udGVudHMgNCAwIFIgL1Jlc291cmNlcyA8PCAvRm9udCA8PCAvRjEgNyAwIFIgPj4gPj4gPj4KZW5kb2JqCjQgMCBvYmoKPDwgL0xlbmd0aCAzNiA+PgpzdHJlYW0KQlQgL0YxIDMyIFRmIDQwIDkwIFRkIChQYWdlIDEpIFRqIEVUCmVuZHN0cmVhbQplbmRvYmoKNSAwIG9iago8PCAvVHlwZSAvUGFnZSAvUGFyZW50IDIgMCBSIC9NZWRpYUJveCBbMCAwIDMwMCAyMDBdIC9Db250ZW50cyA2IDAgUiAvUmVzb3VyY2VzIDw8IC9Gb250IDw8IC9GMSA3IDAgUiA+PiA+PiA+PgplbmRvYmoKNiAwIG9iago8PCAvTGVuZ3RoIDM2ID4+CnN0cmVhbQpCVCAvRjEgMzIgVGYgNDAgOTAgVGQgKFBhZ2UgMikgVGogRVQKZW5kc3RyZWFtCmVuZG9iago3IDAgb2JqCjw8IC9UeXBlIC9Gb250IC9TdWJ0eXBlIC9UeXBlMSAvQmFzZUZvbnQgL0hlbHZldGljYSA+PgplbmRvYmoKeHJlZgowIDgKMDAwMDAwMDAwMCA2NTUzNSBmIAowMDAwMDAwMDA5IDAwMDAwIG4gCjAwMDAwMDAwNTggMDAwMDAgbiAKMDAwMDAwMDEyMSAwMDAwMCBuIAowMDAwMDAwMjQ3IDAwMDAwIG4gCjAwMDAwMDAzMzMgMDAwMDAgbiAKMDAwMDAwMDQ1OSAwMDAwMCBuIAowMDAwMDAwNTQ1IDAwMDAwIG4gCnRyYWlsZXIKPDwgL1NpemUgOCAvUm9vdCAxIDAgUiA+PgpzdGFydHhyZWYKNjE1CiUlRU9GCg==';

const meta: Meta<PdfViewer> = {
  title: '@aurora/components/pdf-viewer',
  component: PdfViewer,
  tags: ['autodocs'],
  argTypes: {
    src: {
      control: { type: 'text' },
      description:
        'URL of the PDF. Required. It is downloaded once, in full, and never requested again, so a short-lived signed URL is enough. When it changes the new file is loaded; if it is the same file (same fingerprint) the reader keeps their page and zoom, otherwise the viewer starts on page 1 fitted to the width.',
    },
    hideSinglePageThumbnails: {
      control: { type: 'boolean' },
      description:
        'Optional, default `false`. When `true`, a document with a single page shows no thumbnail column, so the page takes the whole width. A document with two or more pages always shows its thumbnails.',
    },
    borderless: {
      control: { type: 'boolean' },
      description:
        'Optional, default `false`. When `true`, the viewer draws no border and no rounded corners of its own, so a host that already frames it (a card, a panel) does not show a double frame.',
    },
  },
  args: {
    src: SAMPLE_PDF,
    hideSinglePageThumbnails: false,
    borderless: false,
  },
  parameters: {
    docs: {
      description: {
        component:
          'Main page view, thumbnails panel (optionally hidden for a single-page document), previous/next page with a "page / total" indicator, and zoom in/out with the current percentage. Search, rotation, download and print are deliberately out of scope. Content projected into the component is placed at the right end of the toolbar, so the host can add its own actions there (for example, a link that opens the file in a new tab). The host needs a height (for example `class="block h-[32rem]"`): the viewer fills it and scrolls inside. pdf.js is loaded lazily on first use; its stylesheet and images are copied by `angular.json` to `/pdfjs`. Texts come from the global Transloco scope (`PdfViewer.*`).',
      },
    },
  },
};

export default meta;

export const Default: Story = {
  name: 'document loaded',
  parameters: {
    docs: {
      description: {
        story:
          'Shows a spinner while the file downloads, then the document fitted to the width with its thumbnails. A play interaction would assert that clicking the second thumbnail makes the indicator read "2 / 2", that the previous button is disabled on page 1 and the next one on the last page.',
      },
    },
  },
};

export const LoadFailed: Story = {
  name: 'document cannot be loaded',
  args: {
    src: 'data:application/pdf;base64,bm90IGEgcGRm',
  },
  parameters: {
    docs: {
      description: {
        story:
          'A source that is not a valid PDF (it could equally be an expired URL answering 403) replaces the viewer with a translated error message instead of throwing. A play interaction would assert that the error state is visible and that the page and zoom controls are disabled.',
      },
    },
  },
};
