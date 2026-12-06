/**
 * Testo alternativo per le immagini che arrivano da contenuti scritti in admin
 * (blog, lezioni, compiti). Chi scrive spesso non compila l'alt: senza, i lettori
 * di schermo leggono il nome del file e Google non sa cosa mostra l'immagine.
 *
 * Qui si aggiunge un alt di ripiego (di solito il titolo del contenuto) solo alle
 * <img> che non hanno affatto l'attributo. Un alt="" esplicito resta com'è,
 * perché segnala un'immagine decorativa. L'attributo data-alt-fallback permette
 * di distinguere l'alt di ripiego (es. per non mostrarlo come didascalia).
 */

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

const IMG_TAG = /<img\b[^>]*>/gi;
const HAS_ALT = /\salt\s*=/i;

export function fillMissingImageAlt(html: string, fallback: string): string {
  const alt = fallback.trim();
  if (!html || !alt) return html;
  return html.replace(IMG_TAG, (tag) => {
    if (HAS_ALT.test(tag)) return tag;
    return tag.replace(/^<img\b/i, `<img alt="${escapeAttr(alt)}" data-alt-fallback=""`);
  });
}

/** Alt per l'n-esima immagine di un contenuto con titolo, es. "Ciclo for: immagine 2 di 3". */
export function numberedImageAlt(title: string | null | undefined, index: number, total: number): string {
  const base = title?.trim() || 'Immagine della lezione';
  return total > 1 ? `${base}: immagine ${index + 1} di ${total}` : base;
}
