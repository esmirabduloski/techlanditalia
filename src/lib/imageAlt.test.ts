import { describe, expect, it } from 'vitest';
import { fillMissingImageAlt, numberedImageAlt } from './imageAlt';

describe('fillMissingImageAlt', () => {
  it('aggiunge l\'alt alle immagini che non lo hanno', () => {
    expect(fillMissingImageAlt('<p><img src="a.png"></p>', 'Titolo')).toBe(
      '<p><img alt="Titolo" data-alt-fallback="" src="a.png"></p>',
    );
  });

  it('non tocca alt già presenti, anche vuoti (immagini decorative)', () => {
    const html = '<img src="a.png" alt="Gatto"><img alt="" src="b.png">';
    expect(fillMissingImageAlt(html, 'Titolo')).toBe(html);
  });

  it('esegue l\'escape del testo di ripiego', () => {
    expect(fillMissingImageAlt('<img src="a.png" />', 'Il "for" <base>')).toBe(
      '<img alt="Il &quot;for&quot; &lt;base&gt;" data-alt-fallback="" src="a.png" />',
    );
  });

  it('non fa nulla senza testo di ripiego', () => {
    expect(fillMissingImageAlt('<img src="a.png">', '  ')).toBe('<img src="a.png">');
  });

  it('non confonde attributi come data-alt con alt', () => {
    expect(fillMissingImageAlt('<img data-alt="x" src="a.png">', 'T')).toBe('<img alt="T" data-alt-fallback="" data-alt="x" src="a.png">');
  });
});

describe('numberedImageAlt', () => {
  it('numera solo se ci sono più immagini', () => {
    expect(numberedImageAlt('Ciclo for', 0, 1)).toBe('Ciclo for');
    expect(numberedImageAlt('Ciclo for', 1, 3)).toBe('Ciclo for: immagine 2 di 3');
    expect(numberedImageAlt(undefined, 0, 2)).toBe('Immagine della lezione: immagine 1 di 2');
  });
});
