## Purpose

Provides a reusable image cropper component for the frontend platform layer, so any screen can let a
user frame an image and obtain the cropped result as a file ready to upload.

## ADDED Requirements

### Requirement: The cropper frames an image and emits the result as a Blob

The platform SHALL provide a reusable image cropper component that receives an image source (a `File`,
a `Blob` or a URL), shows it under a fixed, resizable selection that the user frames by dragging the
image, and, when the user confirms,
emits the selected area as a `Blob`. The component SHALL accept the aspect ratio of the selection
(default 1:1), the selection shape (`circle` or `rect`), the output size in pixels, the output image
type (default `image/webp`) and its quality. With shape `circle` the selection SHALL be shown as a
circle while the emitted image stays rectangular with the requested size. The component SHALL emit a
cancel event when the user discards the crop. Its visible texts SHALL come from inputs so the consumer
translates them.

#### Scenario: Confirming emits a Blob of the requested size and type

- **GIVEN** a 1200 × 800 JPEG, aspect ratio 1, shape `circle`, output 256 × 256 `image/webp`
- **WHEN** the user confirms the crop
- **THEN** the component emits one `Blob` of type `image/webp` that decodes to a 256 × 256 image

#### Scenario: Dragging moves the image, not the selection

- **WHEN** the user drags inside or outside the selection
- **THEN** the image moves under the selection
- **AND** the selection stays in place

#### Scenario: The selection keeps the aspect ratio

- **WHEN** the user resizes the selection with aspect ratio 1
- **THEN** the selection stays square

#### Scenario: Cancelling emits no Blob

- **WHEN** the user discards the crop
- **THEN** the component emits the cancel event and no `Blob`

### Requirement: The cropper is documented in the component catalog

The image cropper SHALL ship with a story beside it that documents its inputs, its outputs and at least
one variant besides the default, following the catalog's authoring convention.

#### Scenario: The story exists and type-checks

- **WHEN** the frontend type check runs
- **THEN** the cropper's story compiles and lists the cropper's inputs and outputs
