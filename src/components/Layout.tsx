import { de } from '../i18n/de';
import { ShieldCheck } from 'lucide-react';

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-stone-50 flex flex-col">
      <header className="bg-white/80 backdrop-blur-md border-b border-stone-200/60 py-4 px-6 sticky top-0 z-30">
        <div className="max-w-2xl mx-auto flex items-center gap-2.5">
          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-teal-700 text-white">
            <ShieldCheck size={18} strokeWidth={2.5} />
          </div>
          <div>
            <h1 className="text-lg font-heading font-bold text-stone-900 leading-tight tracking-tight">{de.app.title}</h1>
            <p className="text-xs text-stone-400 font-body leading-tight">{de.app.subtitle}</p>
          </div>
        </div>
      </header>

      <main className="flex-1 py-8 px-5 sm:px-6">
        <div className="max-w-2xl mx-auto">
          {children}
        </div>
      </main>

      <footer className="border-t border-stone-200/60 py-5 px-6">
        <div className="max-w-2xl mx-auto text-xs text-stone-400 text-center font-body leading-relaxed">
          {de.app.disclaimer}
        </div>
      </footer>
    </div>
  );
}
