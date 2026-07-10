import { useState } from 'react';
import { de } from '../i18n/de';
import { Copy, Check, Download } from 'lucide-react';

type Props = {
  letterText: string;
};

export function LetterView({ letterText }: Props) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(letterText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard unavailable — user can select the text manually
    }
  };

  const handleDownload = () => {
    const blob = new Blob([letterText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'widerspruch-nebenkostenabrechnung.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="mt-10">
      <h3 className="font-heading text-xl font-bold text-ink mb-1.5">{de.letter.title}</h3>
      <p className="text-sm text-ink-soft font-body mb-4 max-w-2xl">{de.letter.intro}</p>

      <pre className="whitespace-pre-wrap bg-surface rounded-card border border-line p-6 text-sm font-body text-ink leading-relaxed max-h-96 overflow-y-auto">
        {letterText}
      </pre>

      <div className="flex flex-wrap gap-3 mt-4">
        <button
          onClick={() => void handleCopy()}
          className="inline-flex items-center gap-2 bg-green text-white px-5 py-3 rounded-btn font-body font-semibold text-sm whitespace-nowrap hover:bg-green-deep active:translate-y-px transition-[background-color] duration-150 ease-out cursor-pointer"
        >
          {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
          {copied ? de.letter.copied : de.letter.copy}
        </button>
        <button
          onClick={handleDownload}
          className="inline-flex items-center gap-2 bg-surface border border-line-strong text-ink px-5 py-3 rounded-btn font-body font-semibold text-sm whitespace-nowrap hover:border-ink active:translate-y-px transition-[border-color] duration-150 ease-out cursor-pointer"
        >
          <Download size={15} aria-hidden="true" />
          {de.letter.download}
        </button>
      </div>
    </section>
  );
}
