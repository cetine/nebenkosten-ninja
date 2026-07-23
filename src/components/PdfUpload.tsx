import { useRef, useState } from 'react';
import { de } from '../i18n/de';
import type { ExtractedStatement } from '../pdf/parseStatementText';
import { FileUp, Loader2 } from 'lucide-react';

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
    <div className="mb-5">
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
        className={`w-full cursor-pointer rounded-card border-2 border-dashed p-8 sm:p-10 text-center transition-[border-color,background-color] duration-150 ${
          dragOver
            ? 'border-green bg-green/5'
            : 'border-line-strong bg-surface hover:border-ink-faint'
        }`}
        aria-label={de.form.pdfUpload}
      >
        <div className="flex flex-col items-center gap-2.5">
          {state.kind === 'processing' ? (
            <Loader2 size={24} className="text-green animate-spin" aria-hidden="true" />
          ) : (
            <FileUp size={24} strokeWidth={1.8} className="text-ink-faint" aria-hidden="true" />
          )}
          <p className="font-heading font-semibold text-ink text-sm">
            {state.kind === 'processing' ? de.form.pdfUploadProcessing : de.form.pdfUpload}
          </p>
          <p className="text-xs text-ink-faint font-body max-w-sm">{de.form.pdfUploadHint}</p>
        </div>
      </button>
      <input
        ref={inputRef}
        type="file"
        id="pdf-upload"
        name="pdf-upload"
        accept="application/pdf"
        aria-label={de.form.pdfUpload}
        className="hidden"
        onChange={e => void handleFile(e.target.files?.[0] ?? undefined)}
      />

      {state.kind === 'success' && (
        <p className="mt-3 flex items-start gap-2.5 rounded-input bg-surface border border-line p-3.5 text-sm text-ink font-body animate-[fadeSlideIn_0.2s_ease-out]">
          <span aria-hidden="true" className="mt-1.5 w-2 h-2 rounded-[2px] bg-ok flex-shrink-0" />
          {de.form.pdfUploadSuccess.replace('{count}', String(state.count))}
        </p>
      )}
      {state.kind === 'error' && (
        <p className="mt-3 flex items-start gap-2.5 rounded-input bg-surface border border-line p-3.5 text-sm text-ink font-body animate-[fadeSlideIn_0.2s_ease-out]">
          <span aria-hidden="true" className="mt-1.5 w-2 h-2 rounded-[2px] bg-warn flex-shrink-0" />
          {state.message}
        </p>
      )}
    </div>
  );
}
