import { useRef, useState } from 'react';
import { de } from '../i18n/de';
import type { ExtractedStatement } from '../pdf/parseStatementText';
import { FileUp, Loader2, CheckCircle2, AlertTriangle } from 'lucide-react';

type Props = {
  onExtracted: (statement: ExtractedStatement) => void;
};

type UploadState =
  | { kind: 'idle' }
  | { kind: 'processing' }
  | { kind: 'success'; count: number }
  | { kind: 'error'; message: string };

export function PdfUpload({ onExtracted }: Props) {
  const [state, setState] = useState<UploadState>({ kind: 'idle' });
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file || file.type !== 'application/pdf') return;
    setState({ kind: 'processing' });
    try {
      const { extractStatementFromPdf } = await import('../pdf/extractPdf');
      const statement = await extractStatementFromPdf(file);
      if (statement.positions.length === 0) {
        setState({ kind: 'error', message: de.pdf.noPositionsFound });
        return;
      }
      onExtracted(statement);
      setState({ kind: 'success', count: statement.positions.length });
    } catch (error: unknown) {
      const message = error instanceof Error && error.message === 'NO_TEXT'
        ? de.pdf.noTextFound
        : de.pdf.generalError;
      setState({ kind: 'error', message });
    }
  };

  return (
    <div className="mb-6">
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={e => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={e => {
          e.preventDefault();
          setDragOver(false);
          void handleFile(e.dataTransfer.files[0]);
        }}
        className={`w-full cursor-pointer rounded-3xl border-2 border-dashed p-8 sm:p-10 text-center transition-all duration-200 ${
          dragOver
            ? 'border-[#0d7a4f] bg-[#0d7a4f]/5 scale-[1.01]'
            : 'border-[#ddd9cd] bg-[#f1efe9] hover:border-[#75736c]'
        }`}
        aria-label={de.form.pdfUpload}
      >
        <div className="flex flex-col items-center gap-2.5">
          {state.kind === 'processing' ? (
            <Loader2 size={26} className="text-[#0d7a4f] animate-spin" />
          ) : (
            <div className="flex items-center justify-center w-12 h-12 rounded-2xl bg-[#0d7a4f]/10 text-[#0d7a4f]">
              <FileUp size={22} />
            </div>
          )}
          <p className="font-heading font-semibold text-[#1d1d1f] text-sm">
            {state.kind === 'processing' ? de.form.pdfUploadProcessing : de.form.pdfUpload}
          </p>
          <p className="text-xs text-[#75736c] font-body max-w-sm">{de.form.pdfUploadHint}</p>
        </div>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf"
        className="hidden"
        onChange={e => void handleFile(e.target.files?.[0] ?? undefined)}
      />

      {state.kind === 'success' && (
        <div className="mt-3 flex items-start gap-2 rounded-2xl bg-[#2e9e5b]/8 border border-[#2e9e5b]/25 p-4 text-sm text-[#1d1d1f] font-body animate-[fadeSlideIn_0.2s_ease-out]">
          <CheckCircle2 size={16} className="text-[#2e9e5b] mt-0.5 flex-shrink-0" />
          {de.form.pdfUploadSuccess.replace('{count}', String(state.count))}
        </div>
      )}
      {state.kind === 'error' && (
        <div className="mt-3 flex items-start gap-2 rounded-2xl bg-[#d98b1f]/8 border border-[#d98b1f]/25 p-4 text-sm text-[#1d1d1f] font-body animate-[fadeSlideIn_0.2s_ease-out]">
          <AlertTriangle size={16} className="text-[#d98b1f] mt-0.5 flex-shrink-0" />
          {state.message}
        </div>
      )}
    </div>
  );
}
