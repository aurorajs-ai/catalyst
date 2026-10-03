import type { Meta, StoryObj } from '../../story.types';
import { ImageCropper } from './image-cropper.component';

type Story = StoryObj<ImageCropper>;

/** Offline 600x400 SVG so the stories need no network and no asset file. */
const SAMPLE_IMAGE =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400">' +
      '<rect width="600" height="400" fill="#dbeafe"/>' +
      '<circle cx="180" cy="140" r="70" fill="#f59e0b"/>' +
      '<path d="M0 400 L220 180 L380 330 L470 250 L600 400 Z" fill="#2563eb"/>' +
      '</svg>',
  );

const meta: Meta<ImageCropper> = {
  title: '@aurora/components/image-cropper',
  component: ImageCropper,
  tags: ['autodocs'],
  argTypes: {
    src: {
      control: false,
      description:
        'Image to frame: a `File`/`Blob` (an object URL is created and revoked by the component) or a URL string. Required. Not editable through a control; the stories pass an inline SVG data URI.',
    },
    aspectRatio: {
      control: { type: 'number', min: 0.1, step: 0.1 },
      description:
        'Width / height ratio of the selection frame. `1` keeps it square; the frame keeps the ratio while the user resizes it.',
    },
    shape: {
      control: { type: 'select', options: ['circle', 'rect'] },
      description:
        'How the frame is drawn. `circle` only rounds the frame visually: the emitted Blob stays rectangular, so whoever displays it applies the rounding.',
    },
    outputWidth: {
      control: { type: 'number', min: 1, step: 16 },
      description: 'Width in pixels of the exported image.',
    },
    outputHeight: {
      control: { type: 'number', min: 1, step: 16 },
      description: 'Height in pixels of the exported image.',
    },
    outputType: {
      control: 'text',
      description:
        'MIME type of the exported image. If the browser cannot encode it, the image is exported as `image/jpeg` instead; the emitted Blob carries its real type.',
    },
    outputQuality: {
      control: { type: 'number', min: 0, max: 1, step: 0.05 },
      description: 'Encoder quality between 0 and 1, used by lossy types such as `image/webp`.',
    },
    confirmLabel: {
      control: 'text',
      description: 'Text of the confirm button. The consumer passes the translated string.',
    },
    cancelLabel: {
      control: 'text',
      description: 'Text of the cancel button. The consumer passes the translated string.',
    },
    cropped: {
      action: 'cropped',
      description:
        'Emitted with the cropped image as a `Blob` of `outputType` and `outputWidth` x `outputHeight` when the user confirms.',
    },
    cancelled: {
      action: 'cancelled',
      description: 'Emitted with no payload when the user discards the crop. No Blob is emitted.',
    },
    failed: {
      action: 'failed',
      description:
        'Emitted with no payload instead of `cropped` when the selection cannot be exported. The consumer shows its own message; the cropper stays usable.',
    },
  },
  args: {
    src: SAMPLE_IMAGE,
    aspectRatio: 1,
    shape: 'circle',
    outputWidth: 256,
    outputHeight: 256,
    outputType: 'image/webp',
    outputQuality: 0.9,
    confirmLabel: 'Confirm',
    cancelLabel: 'Cancel',
  },
  parameters: {
    aurora: {
      category: 'form',
      when: 'Let a user frame an image under a fixed, resizable selection and get the cropped result as a Blob ready to upload (avatars today, any image crop later).',
      whenNot:
        'To upload an already-prepared file with progress and no framing, use `progress-uploader`.',
    },
    docs: {
      description: {
        component:
          'Frames an image under a fixed, resizable selection and emits the selected area as a `Blob`. The user drags the image under the frame; the frame itself does not move. cropperjs v2 is loaded lazily through the `IMAGE_CROPPER_ENGINE` token the first time the component is created, so screens that never crop do not pay for it. The component knows nothing about what happens to the Blob: the consumer encodes or uploads it and translates the button labels.',
      },
    },
  },
};

export default meta;

// ─── Default ─────────────────────────────────────────────────────────────────

export const Default: Story = {
  args: {
    shape: 'circle',
    aspectRatio: 1,
    outputWidth: 256,
    outputHeight: 256,
    outputType: 'image/webp',
    outputQuality: 0.9,
  },
  parameters: {
    docs: {
      description: {
        story:
          'Circular 1:1 avatar crop. The frame is fixed and resizable; dragging inside or outside it moves the image under it. Confirm emits one 256x256 `image/webp` Blob (rectangular, even though the frame looks round); Cancel emits `cancelled` and no Blob. When Storybook is reintroduced, a `play` interaction would assert: after confirm, `cropped` emits exactly one Blob of type `image/webp`; after cancel, `cancelled` emits and `cropped` does not.',
      },
    },
  },
};

// ─── Variant: rectangle shape ────────────────────────────────────────────────

export const RectangleShape: Story = {
  args: {
    shape: 'rect',
    aspectRatio: 16 / 9,
    outputWidth: 640,
    outputHeight: 360,
  },
  name: 'Rectangle shape',
  parameters: {
    docs: {
      description: {
        story:
          'A 16:9 rectangular frame exporting 640x360. It shows that `aspectRatio` and the output size are independent inputs and that the Blob always matches the requested size. When Storybook is reintroduced, a `play` interaction would resize the frame and assert that it keeps the 16:9 ratio.',
      },
    },
  },
};
