import type { Meta, StoryObj } from '../../story.types';
import { ColorPicker } from './color-picker.component';

type Story = StoryObj<ColorPicker>;

const meta: Meta<ColorPicker> = {
  title: '@aurora/components/color-picker',
  component: ColorPicker,
  tags: ['autodocs'],
  argTypes: {
    value: {
      control: 'text',
      description:
        'Current color value bound to the picker. Accepts `#RRGGBB` strings (with or without `#`) or `null` (no color set). The component normalises the emitted value to uppercase `#RRGGBB`.',
    },
    variant: {
      control: { type: 'select', options: ['basic', 'selector', 'advanced'] },
      description:
        '`basic` — text field + static swatch only, no popover. `selector` (default) — opens a popover with a saturation/brightness box, hue slider, and 16 presets. `advanced` — like selector plus a HEX/RGB format toggle and a copy button.',
    },
    disabled: {
      control: 'boolean',
      description: 'When true, the entire component is non-interactive.',
    },
    placeholder: {
      control: 'text',
      description:
        'Placeholder text shown in the text input when the value is empty. Should be a representative hex string such as `#3B82F6`.',
    },
    inputId: {
      control: 'text',
      description:
        'Forwarded as `id` to the internal `<input>` element so an external `<label for>` can target it. Required for a11y when used inside a form field.',
    },
    errorMessage: {
      control: 'text',
      description:
        'Message shown below the field when the user types an invalid color. Defaults to a Spanish string; pass a translated value from the host when i18n is needed.',
    },
    valueChange: {
      action: 'valueChange',
      description:
        'Emitted with an uppercase `#RRGGBB` string on every valid parse — keystroke, drag, or preset click. NOT emitted for invalid input.',
    },
  },
  args: {
    value: '#3B82F6',
    variant: 'selector',
    disabled: false,
    placeholder: '#000000',
    inputId: null,
    errorMessage: 'Introduce un código HEX válido.',
  },
  parameters: {
    aurora: {
      category: 'form',
      when: 'Use to let a user choose a branding or accent color that will be stored as a hex string — for example the app-card color in the Hub Launchpad. Pair with a reactive form control via `[value]` + `(valueChange)="form.controls.color.setValue($event)"`.',
      whenNot:
        'Not a full CVA control — do NOT use inside `formControlName` directly. For color needs that include opacity, HSLA, or palette management, use a dedicated color-management library instead.',
    },
    docs: {
      description: {
        component:
          'Selector de color para campos de branding (p. ej. color de aplicación del Hub Launchpad): entrada HEX directa para quien trae el color de su guía de estilo, y popover con área HSV + presets para quien lo elige visualmente. Pure input/output (no CVA, Signal-Forms-ready). State is kept in HSV to avoid round-trip drift during drag. Emits uppercase `#RRGGBB` on every valid parse.',
      },
    },
  },
};

export default meta;

// ─── Default ─────────────────────────────────────────────────────────────────

export const Default: Story = {
  args: {
    value: '#3B82F6',
    variant: 'selector',
  },
  parameters: {
    docs: {
      description: {
        story:
          'Variante `selector` con el color azul de marca (#3B82F6) pre-cargado. El swatch y el chevron abren un popover con el área HSV, el slider de matiz y 16 presets. When Storybook is reintroduced, a `play` interaction would: click the swatch button, drag the sat-box thumb, and assert that `valueChange` emits a valid uppercase hex.',
      },
    },
  },
};

// ─── Variant: basic ───────────────────────────────────────────────────────────

export const Basic: Story = {
  args: {
    value: '#3B82F6',
    variant: 'basic',
  },
  name: 'Variante básica',
  parameters: {
    docs: {
      description: {
        story:
          'Variante `basic`: campo de texto con swatch estático. Sin popover. Útil cuando el usuario conoce el código HEX exacto (p. ej. importa su guía de estilo corporativa) y no necesita elegir visualmente. El estado de error se muestra bajo el campo cuando el texto tiene 6+ caracteres pero no parsea como color válido. When Storybook is reintroduced, a `play` interaction would: type "#ZZZZZZ" and assert that the error paragraph appears; then type "#FF0000" and assert it disappears and `valueChange` emits "#FF0000".',
      },
    },
  },
};

// ─── Variant: advanced ───────────────────────────────────────────────────────

export const Advanced: Story = {
  args: {
    value: '#22C55E',
    variant: 'advanced',
  },
  name: 'Variante avanzada',
  parameters: {
    docs: {
      description: {
        story:
          'Variante `advanced`: como `selector` pero con toggle HEX/RGB en el popover y botón de copiar al portapapeles (icono copy → check verde por 1.3 s). Útil cuando el destinatario del color trabaja con sistemas que consumen formato RGB. When Storybook is reintroduced, a `play` interaction would: open the popover, toggle to RGB, assert rawText becomes "rgb(...)", click copy, assert the check icon appears, wait 1.4 s, assert it reverts to copy icon.',
      },
    },
  },
};

// ─── State: disabled ─────────────────────────────────────────────────────────

export const Disabled: Story = {
  args: {
    value: '#EF4444',
    variant: 'selector',
    disabled: true,
  },
  name: 'Estado: disabled',
  parameters: {
    docs: {
      description: {
        story:
          'El componente completo es no-interactivo: swatch, texto y botones están deshabilitados. El color almacenado sigue visible (swatch rojo, texto pre-cargado). `bg-muted opacity-55 cursor-not-allowed` se aplica al contenedor del campo. When Storybook is reintroduced, a `play` interaction would: assert that clicking the swatch and typing in the text field produce no `valueChange` emissions.',
      },
    },
  },
};

// ─── State: error (basic) ────────────────────────────────────────────────────

export const BasicError: Story = {
  args: {
    value: null,
    variant: 'basic',
    placeholder: '#3B82F6',
  },
  name: 'Estado: error (básico)',
  parameters: {
    docs: {
      description: {
        story:
          'Demuestra el estado de error en la variante `basic`: el usuario ha escrito 6+ caracteres que no forman un HEX válido. El borde cambia a `destructive`, aparece el mensaje de error con el icono `lucideCircleAlert`, y el swatch queda en negro (#000000 fallback). Para reproducirlo en Stories: escribir "#ZZZZZZ" en el campo.',
      },
    },
  },
};

// ─── Null / empty ────────────────────────────────────────────────────────────

export const NullableEmpty: Story = {
  args: {
    value: null,
    variant: 'selector',
    placeholder: '#3B82F6',
  },
  name: 'Sin color asignado (nullable)',
  parameters: {
    docs: {
      description: {
        story:
          'Estado nullable: `value` es `null`, el campo está vacío y el swatch muestra #000000 como fallback sin emitir. Útil para registros de apps nuevas donde el color todavía no ha sido asignado.',
      },
    },
  },
};
