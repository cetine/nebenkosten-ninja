import { de } from '../i18n/de';
import { ShieldCheck, Shield, Globe, Heart } from 'lucide-react';

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-white flex flex-col relative overflow-hidden">
      {/* Decorative gradient blur circles */}
      <div
        className="absolute top-32 -left-40 w-[500px] h-[500px] rounded-full bg-blue-400/[0.04] blur-3xl animate-[float_20s_ease-in-out_infinite] pointer-events-none"
        aria-hidden="true"
      />
      <div
        className="absolute top-[60%] -right-32 w-[400px] h-[400px] rounded-full bg-purple-400/[0.03] blur-3xl animate-[float_20s_ease-in-out_infinite_-7s] pointer-events-none"
        aria-hidden="true"
      />
      <div
        className="absolute bottom-20 left-1/3 w-[350px] h-[350px] rounded-full bg-orange-400/[0.03] blur-3xl animate-[float_20s_ease-in-out_infinite_-13s] pointer-events-none"
        aria-hidden="true"
      />

      <header className="bg-white border-b border-[#d2d2d7]/60 py-4 px-6 sticky top-0 z-30">
        <div className="max-w-5xl mx-auto flex items-center gap-2.5">
          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#0071e3] text-white">
            <ShieldCheck size={18} strokeWidth={2.5} />
          </div>
          <div>
            <h1 className="text-lg font-heading font-bold text-[#1d1d1f] leading-tight tracking-tight">
              {de.app.title}
            </h1>
            <p className="text-xs text-[#86868b] font-body leading-tight">
              {de.app.subtitle}
            </p>
          </div>
        </div>
      </header>

      <main className="flex-1 py-20 px-5 sm:px-6 relative z-10">
        <div className="max-w-5xl mx-auto">
          {children}
        </div>
      </main>

      <footer className="border-t border-[#d2d2d7]/60 py-8 px-6 relative z-10">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 mb-5">
            <div className="flex items-center gap-1.5 text-xs text-[#86868b] font-body">
              <Shield size={14} strokeWidth={2} />
              <span>DSGVO-konform</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-[#86868b] font-body">
              <ShieldCheck size={14} strokeWidth={2} />
              <span>Keine Rechtsberatung</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-[#86868b] font-body">
              <Globe size={14} strokeWidth={2} />
              <span>Made in Germany</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-[#86868b] font-body">
              <Heart size={14} strokeWidth={2} />
              <span>Kostenlos</span>
            </div>
          </div>
          <p className="text-xs text-[#86868b] text-center font-body leading-relaxed">
            {de.app.disclaimer}
          </p>
        </div>
      </footer>
    </div>
  );
}
