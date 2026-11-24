import { toolsAssistantSplitSentences } from './tools-assistant-split-sentences.function.js';

/** Feeds the deltas in order and returns every sentence yielded, the final flush included. */
const split = (deltas: string[]): string[] => {
  const splitter = toolsAssistantSplitSentences();
  const sentences = deltas.flatMap((delta) => splitter.push(delta));
  return [...sentences, ...splitter.flush()];
};

const chars = (text: string): string[] => [...text];

describe('toolsAssistantSplitSentences', () => {
  it.each([
    ['a period', 'Abre la pantalla. Pulsa Nuevo.', ['Abre la pantalla.', 'Pulsa Nuevo.']],
    [
      'a question mark',
      'Quieres crearlo ahora? Pulsa Nuevo ahora.',
      ['Quieres crearlo ahora?', 'Pulsa Nuevo ahora.'],
    ],
    [
      'an exclamation mark',
      'Muy bien hecho! Ahora guarda el formulario.',
      ['Muy bien hecho!', 'Ahora guarda el formulario.'],
    ],
    [
      'an ellipsis character',
      'Bueno pues vamos… Pulsa Nuevo ahora.',
      ['Bueno pues vamos…', 'Pulsa Nuevo ahora.'],
    ],
    [
      'three dots',
      'Bueno pues vamos... Pulsa Nuevo ahora.',
      ['Bueno pues vamos...', 'Pulsa Nuevo ahora.'],
    ],
    [
      'a mixed run',
      'Seguro que si?! Pulsa Nuevo ahora.',
      ['Seguro que si?!', 'Pulsa Nuevo ahora.'],
    ],
  ])('cuts at %s followed by a space', (_label, text, expected) => {
    expect(split([text])).toEqual(expected);
  });

  it('keeps a Spanish opening mark with the sentence it opens', () => {
    expect(split(['Todo bien por aquí. ¿Quieres crear uno nuevo? ¡Pulsa Nuevo ahora!'])).toEqual([
      'Todo bien por aquí.',
      '¿Quieres crear uno nuevo?',
      '¡Pulsa Nuevo ahora!',
    ]);
  });

  it.each([
    [
      'a decimal',
      'El total son 3.5 euros en la factura. Revísalo.',
      ['El total son 3.5 euros en la factura.', 'Revísalo.'],
    ],
    [
      'a thousands separator',
      'Son 1.000 unidades pedidas hoy. Revísalas.',
      ['Son 1.000 unidades pedidas hoy.', 'Revísalas.'],
    ],
    [
      'a clock time',
      'Se cierra a las 10:30 de la noche. Revísalo.',
      ['Se cierra a las 10:30 de la noche.', 'Revísalo.'],
    ],
    [
      'an amount with decimals',
      'Cuesta 1.210,50 euros en total. Revísalo.',
      ['Cuesta 1.210,50 euros en total.', 'Revísalo.'],
    ],
  ])('never cuts inside %s', (_label, text, expected) => {
    expect(split([text])).toEqual(expected);
  });

  it.each([
    [
      'p. ej.',
      'Hay varios estados, p. ej. borrador o enviada. Elige uno.',
      ['Hay varios estados, p. ej. borrador o enviada.', 'Elige uno.'],
    ],
    [
      'etc.',
      'Rellena nombre, código, etc. antes de guardar. Después sigue.',
      ['Rellena nombre, código, etc. antes de guardar.', 'Después sigue.'],
    ],
    [
      'Sr.',
      'Pregunta al Sr. García sobre la factura. Luego sigue.',
      ['Pregunta al Sr. García sobre la factura.', 'Luego sigue.'],
    ],
  ])('never cuts after the abbreviation %s', (_label, text, expected) => {
    expect(split([text])).toEqual(expected);
  });

  it('never cuts inside a navigation path written with >', () => {
    expect(
      split(['Pulsa Nuevo en Buzones (Plataforma > Herramientas > Mailboxes). Luego guarda.']),
    ).toEqual(['Pulsa Nuevo en Buzones (Plataforma > Herramientas > Mailboxes).', 'Luego guarda.']);
  });

  it('merges a very short first sentence with the next one', () => {
    expect(split(['Sí. Pulsa Nuevo y rellena el formulario. Guarda.'])).toEqual([
      'Sí. Pulsa Nuevo y rellena el formulario.',
      'Guarda.',
    ]);
  });

  it('does not merge a short sentence that is not the first', () => {
    expect(split(['Abre la pantalla de facturas. Sí. Pulsa Nuevo ahora.'])).toEqual([
      'Abre la pantalla de facturas.',
      'Sí.',
      'Pulsa Nuevo ahora.',
    ]);
  });

  it('flushes a short first sentence alone when nothing follows', () => {
    expect(split(['Sí.'])).toEqual(['Sí.']);
  });

  it('flushes the remainder without a final boundary when the answer closes', () => {
    expect(split(['Abre la pantalla. Pulsa Nuevo'])).toEqual(['Abre la pantalla.', 'Pulsa Nuevo']);
  });

  it('flushes a last sentence whose period ends the answer', () => {
    expect(split(['Abre la pantalla de facturas.'])).toEqual(['Abre la pantalla de facturas.']);
  });

  it('yields nothing for an empty answer', () => {
    expect(split([''])).toEqual([]);
    expect(split([])).toEqual([]);
  });

  it('waits for the next character before deciding a period is a boundary', () => {
    const splitter = toolsAssistantSplitSentences();

    expect(splitter.push('Abre la pantalla de facturas.')).toEqual([]);
    expect(splitter.push(' Pulsa')).toEqual(['Abre la pantalla de facturas.']);
  });

  it('does not cut a decimal whose digits arrive in the next delta', () => {
    expect(split(['El total son 3.', '5 euros en la factura. Revísalo.'])).toEqual([
      'El total son 3.5 euros en la factura.',
      'Revísalo.',
    ]);
  });

  it('does not cut an abbreviation split across deltas', () => {
    expect(split(['Hay varios estados, p', '. ej', '. borrador o enviada. Elige uno.'])).toEqual([
      'Hay varios estados, p. ej. borrador o enviada.',
      'Elige uno.',
    ]);
  });

  it('gives the same sentences however the answer is split, even one character at a time', () => {
    const text =
      'Sí. Cuesta 1.210,50 euros, p. ej. el lunes a las 10:30. ¿Lo ves? Pulsa Nuevo… Fin.';

    expect(split(chars(text))).toEqual(split([text]));
    expect(split([text])).toEqual([
      'Sí. Cuesta 1.210,50 euros, p. ej. el lunes a las 10:30.',
      '¿Lo ves?',
      'Pulsa Nuevo…',
      'Fin.',
    ]);
  });

  it('collapses the whitespace between sentences, never inside them', () => {
    expect(split(['Abre la pantalla de facturas.\n\n  Pulsa Nuevo ahora.'])).toEqual([
      'Abre la pantalla de facturas.',
      'Pulsa Nuevo ahora.',
    ]);
  });

  it('keeps independent state per splitter', () => {
    const first = toolsAssistantSplitSentences();
    const second = toolsAssistantSplitSentences();

    first.push('Una frase sin cerrar');

    expect(second.flush()).toEqual([]);
  });
});
