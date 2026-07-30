import { de } from '../i18n/de';

/** Rein typografische Wortmarke, kein Glyph-Kasten */
function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`font-heading font-extrabold tracking-[-0.03em] text-ink ${className}`}>
      Nebenkosten<span className="text-green"> Ninja</span>
    </span>
  );
}

const RATGEBER_LINKS = [
  { href: '/ratgeber/nebenkostenabrechnung-pruefen', label: 'Abrechnung prüfen' },
  { href: '/ratgeber/nebenkostenabrechnung-frist', label: 'Fristen (§556 BGB)' },
  { href: '/ratgeber/nicht-umlagefaehige-nebenkosten', label: 'Nicht umlagefähige Kosten' },
  { href: '/ratgeber/nebenkosten-pro-qm', label: 'Nebenkosten pro m²' },
  { href: '/ratgeber/widerspruch-nebenkostenabrechnung', label: 'Widerspruch einlegen' },
];

const LEGAL_LINKS = [
  { href: '/impressum', label: 'Impressum' },
  { href: '/datenschutz', label: 'Datenschutz' },
  { href: '/agb', label: 'AGB' },
  { href: '/widerruf', label: 'Widerrufsbelehrung' },
];

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-paper flex flex-col">
      <header className="bg-paper/95 backdrop-blur border-b border-line py-3.5 px-6 sticky top-0 z-30">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
          <a href="/" className="text-[19px] leading-none"><Wordmark /></a>
          <span className="hidden sm:block font-mono text-[11px] text-ink-faint uppercase tracking-wider">
            {de.app.subtitle}
          </span>
        </div>
      </header>

      <main className="flex-1 py-10 sm:py-14 px-5 sm:px-6">
        <div className="max-w-5xl mx-auto">
          {children}
        </div>
      </main>

      {/* Kolophon: ein dichter typografischer Abschluss statt Link-Spalten */}
      <footer className="border-t border-line py-10 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 pb-5 border-b border-line">
            <span className="text-[17px]"><Wordmark /></span>
            <span className="font-mono text-[11px] text-ink-faint">
              Prüfung im Browser · keine Rechtsberatung
            </span>
          </div>

          <div className="pt-5 space-y-4 text-xs text-ink-faint font-body leading-relaxed">
            <p className="max-w-3xl">
              Nebenkosten Ninja prüft Nebenkostenabrechnungen regelbasiert gegen §2 BetrKV, §556 BGB,
              die HeizkostenV, das CO2KostAufG, die TKG-Novelle 2024 und den Betriebskostenspiegel des
              Deutschen Mieterbunds (DMB). Zwischen Nebenkosten Ninja und dem Deutschen Mieterbund e. V.
              besteht keine Verbindung; dessen Betriebskostenspiegel wird lediglich als öffentlich
              zugängliche Vergleichsgröße herangezogen. {de.app.disclaimer}
            </p>

            <p className="max-w-3xl">
              <a className="font-mono text-[11px] uppercase tracking-[0.08em] hover:text-ink transition-colors duration-150" href="/ratgeber/">Ratgeber</a>{': '}
              {RATGEBER_LINKS.map(link => (
                <span key={link.href}>
                  <a className="underline decoration-line underline-offset-2 hover:text-ink hover:decoration-ink transition-colors duration-150" href={link.href}>
                    {link.label}
                  </a>
                  {' · '}
                </span>
              ))}
              <a className="underline decoration-line underline-offset-2 hover:text-ink hover:decoration-ink transition-colors duration-150" href="/ratgeber/">
                alle Artikel
              </a>
            </p>

            <p className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] uppercase tracking-[0.08em]">
              {LEGAL_LINKS.map(link => (
                <a
                  key={link.href}
                  className="text-ink-faint hover:text-ink transition-colors duration-150"
                  href={link.href}
                  target="_blank"
                  rel="noopener"
                >
                  {link.label}
                  <span className="sr-only"> (öffnet in neuem Tab)</span>
                </a>
              ))}
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
