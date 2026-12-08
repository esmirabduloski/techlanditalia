import { describe, expect, it } from 'vitest';
import { PREVIEW_SANDBOX, STORAGE_SHIM, escapeAttribute, previewTabHtml, withStorageShim } from './sandboxedPreview';

describe('PREVIEW_SANDBOX', () => {
  it('non concede la stessa origine del sito (M-06)', () => {
    expect(PREVIEW_SANDBOX).toContain('allow-scripts');
    expect(PREVIEW_SANDBOX).not.toContain('allow-same-origin');
  });
});

describe('withStorageShim', () => {
  it('mette lo shim subito dopo <head>, prima del codice dello studente', () => {
    const doc = withStorageShim('<html><head><style>p{}</style></head><body><script>localStorage.x=1</script></body></html>');
    expect(doc.indexOf(STORAGE_SHIM)).toBeGreaterThan(doc.indexOf('<head>'));
    expect(doc.indexOf(STORAGE_SHIM)).toBeLessThan(doc.indexOf('<style>'));
  });

  it('senza <head> lo mette in cima', () => {
    expect(withStorageShim('<p>x</p>').startsWith(`<script>${STORAGE_SHIM}</script>`)).toBe(true);
  });
});

describe('previewTabHtml', () => {
  it('nella nuova scheda il codice resta in un iframe isolato, mai eseguito nella pagina', () => {
    const tab = previewTabHtml('<p>"ciao" & <script>alert(1)</script></p>');
    expect(tab).toContain(`sandbox="${PREVIEW_SANDBOX}"`);
    expect(tab).not.toContain('<script>alert(1)</script>');
    expect(tab).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    // L'unico tag <script> vero della pagina contenitore non esiste
    expect(tab.match(/<script/gi)).toBeNull();
  });

  it('escapeAttribute non lascia chiudere l\'attributo', () => {
    expect(escapeAttribute('" onload="x')).not.toContain('"');
  });
});
