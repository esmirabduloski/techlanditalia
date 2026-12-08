// Anteprima isolata del codice web degli studenti (SECURITY_AUDIT M-06).
//
// Il codice gira in un iframe sandbox SENZA allow-same-origin: il documento ha
// un'origine opaca, quindi non può leggere localStorage, cookie o DOM del sito
// (dove vive il token di sessione di chi apre l'anteprima: studente, insegnante,
// admin). Il documento passa da srcdoc, non da un URL blob: (un blob creato dalla
// pagina ha l'origine del sito).

// Stessi permessi di prima, tolto allow-same-origin
export const PREVIEW_SANDBOX = 'allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox';

// In un'origine opaca localStorage, sessionStorage e document.cookie lanciano
// SecurityError. Molti esercizi li usano: li sostituiamo con versioni in memoria
// (i dati restano finché l'anteprima non viene ricaricata).
export const STORAGE_SHIM = `(function(){
  function mem(){
    var d = Object.create(null);
    return {
      getItem: function(k){ k = String(k); return k in d ? d[k] : null; },
      setItem: function(k, v){ d[String(k)] = String(v); },
      removeItem: function(k){ delete d[String(k)]; },
      clear: function(){ d = Object.create(null); },
      key: function(i){ var ks = Object.keys(d); return i >= 0 && i < ks.length ? ks[i] : null; },
      get length(){ return Object.keys(d).length; }
    };
  }
  ['localStorage', 'sessionStorage'].forEach(function(name){
    try { window[name].getItem('x'); }
    catch (e) { try { Object.defineProperty(window, name, { value: mem(), configurable: true }); } catch (e2) {} }
  });
  try { void document.cookie; }
  catch (e) {
    var jar = {};
    try {
      Object.defineProperty(document, 'cookie', {
        configurable: true,
        get: function(){ return Object.keys(jar).map(function(k){ return k + '=' + jar[k]; }).join('; '); },
        set: function(v){
          var p = String(v).split(';')[0], i = p.indexOf('=');
          if (i > 0) jar[p.slice(0, i).trim()] = p.slice(i + 1).trim();
        }
      });
    } catch (e2) {}
  }
})();`;

// Mette lo shim prima di qualsiasi script dello studente
export function withStorageShim(doc: string): string {
  const tag = `<script>${STORAGE_SHIM}</script>`;
  const head = doc.match(/<head[^>]*>/i);
  if (head && head.index !== undefined) {
    const at = head.index + head[0].length;
    return doc.slice(0, at) + tag + doc.slice(at);
  }
  return tag + doc;
}

export function escapeAttribute(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// Pagina "contenitore" per la nuova scheda: nessuno script, solo un iframe
// isolato a tutta pagina con il codice dello studente in srcdoc.
export function previewTabHtml(doc: string, title = 'Anteprima'): string {
  return `<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeAttribute(title)}</title>
<style>html,body{margin:0;height:100%;background:#fff}iframe{border:0;width:100%;height:100%;display:block}</style>
</head>
<body>
<iframe title="${escapeAttribute(title)}" sandbox="${PREVIEW_SANDBOX}" srcdoc="${escapeAttribute(withStorageShim(doc))}"></iframe>
</body>
</html>`;
}

export function openPreviewTab(doc: string): void {
  const blob = new Blob([previewTabHtml(doc)], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  window.open(url, '_blank', 'noopener');
  // La scheda ha già caricato (o sta caricando) il documento
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
