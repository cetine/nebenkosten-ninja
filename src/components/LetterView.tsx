import { useState } from 'react';
import { de } from '../i18n/de';
import { Copy, Check, Download, Mail } from 'lucide-react';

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
    <div className="bg-[#f1efe9] rounded-3xl p-8 sm:p-10 mt-6">
      <h3 className="font-heading text-lg font-semibold text-[#1d1d1f] mb-1.5 flex items-center gap-2.5">
        <div className="flex items-center justify-center w-8 h-8 rounded-xl bg-[#0d7a4f]/10 text-[#0d7a4f]">
          <Mail size={15} />
        </div>
        {de.letter.title}
      </h3>
      <p className="text-sm text-[#75736c] font-body mb-5">{de.letter.intro}</p>

      <pre className="whitespace-pre-wrap bg-white rounded-2xl border border-[#ddd9cd] p-6 text-sm font-body text-[#1d1d1f] leading-relaxed max-h-96 overflow-y-auto">
        {letterText}
      </pre>

      <div className="flex flex-wrap gap-3 mt-5">
        <button
          onClick={() => void handleCopy()}
          className="inline-flex items-center gap-2 bg-[#0d7a4f] text-white px-5 py-3 rounded-2xl font-heading font-semibold text-sm hover:bg-[#0a6943] active:scale-[0.98] transition-all cursor-pointer"
        >
          {copied ? <Check size={15} /> : <Copy size={15} />}
          {copied ? de.letter.copied : de.letter.copy}
        </button>
        <button
          onClick={handleDownload}
          className="inline-flex items-center gap-2 bg-white border border-[#ddd9cd] text-[#1d1d1f] px-5 py-3 rounded-2xl font-heading font-semibold text-sm hover:bg-[#f1efe9] active:scale-[0.98] transition-all cursor-pointer"
        >
          <Download size={15} />
          {de.letter.download}
        </button>
      </div>
    </div>
  );
}
