import { useMemo } from 'react';
import { PREVIEW_SANDBOX, withStorageShim } from '@/lib/sandboxedPreview';

// Iframe dell'anteprima web: il codice dello studente gira in un'origine opaca
// e non può leggere la sessione di chi guarda (SECURITY_AUDIT M-06).
export function SandboxedPreviewFrame({
  html,
  title = 'Preview',
  className,
}: {
  html: string;
  title?: string;
  className?: string;
}) {
  const srcDoc = useMemo(() => withStorageShim(html), [html]);
  return <iframe srcDoc={srcDoc} title={title} className={className} sandbox={PREVIEW_SANDBOX} />;
}
