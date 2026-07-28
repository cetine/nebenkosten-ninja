import { useRef, useState } from 'react';
import { de } from '../i18n/de';
import type { ExtractedStatement } from '../pdf/parseStatementText';
import type { PageImage } from '../pdf/renderPages';
import {
  checkAiAvailable, runOcrExtract, runVisionExtract, RateLimitedError, ImagesTooLargeError, CapacityExhaustedError,
} from '../payment/client';
import { track, trackError } from '../analytics/track';
import { looksLikeStatement } from '../../api/_lib/looksLikeStatement';
import { isSpreadsheetFile, parseSpreadsheetFile } from '../spreadsheet/parseSpreadsheet';
import { ACCEPT_ATTRIBUTE, classifyFile, isProbablyHeic } from '../upload/acceptedFiles';
import { FileUp, Loader2, ScanText } from 'lucide-react';

type Props = {
  onExtracted: (statement: ExtractedStatement) => void;
};

type UploadState =
  | { kind: 'idle' }
  | { kind: 'processing' }
  // Scanned PDF (no text layer): offer on-device OCR instead of a dead end.
  | { kind: 'scanned'; file: File }
  | { kind: 'ocr'; progress: number }
  // OCR read text but the parser found no positions: offer the AI fallback.
  | { kind: 'ocrAiOffer'; rawText: string }
  | { kind: 'ocrAiRunning' }
  // Photographed statement: decoded into a page image, awaiting consent to send it to the
  // vision endpoint (same consent-gate pattern as ocrAiOffer, just for a photo instead of text).
  | { kind: 'visionOffer'; images: PageImage[] }
  | { kind: 'visionRunning' }
  | { kind: 'success'; count: number; note?: string }
  | { kind: 'error'; message: string };

export function PdfUpload({ onExtracted }: Props) {
  const [state, setState] = useState<UploadState>({ kind: 'idle' });
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSpreadsheet = async (file: File) => {
    track('spreadsheet_uploaded');
    setState({ kind: 'processing' });
    try {
      const statement = await parseSpreadsheetFile(file);
      if (statement.positions.length === 0) {
        setState({ kind: 'error', message: de.pdf.spreadsheetNoPositions });
        return;
      }
      onExtracted(statement);
      setState({ kind: 'success', count: statement.positions.length });
    } catch (error: unknown) {
      trackError('spreadsheet_error', error instanceof Error ? error.message : String(error), 'PdfUpload.handleSpreadsheet');
      setState({ kind: 'error', message: de.pdf.spreadsheetError });
    }
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    if (isSpreadsheetFile(file)) { void handleSpreadsheet(file); return; }
    // Anything that isn't a PDF, a spreadsheet, or a recognised image gets a
    // visible rejection instead of the previous silent no-op. classifyFile
    // already recognises a photographed statement as 'image' so the file
    // picker and drop zone stop blocking it at the gate.
    const kind = classifyFile(file);
    if (kind === 'unsupported') {
      setState({ kind: 'error', message: de.pdf.unsupportedFile });
      return;
    }
    if (kind === 'image') {
      track('image_uploaded');
      setState({ kind: 'processing' });
      try {
        // Befund (Minor): photos can ONLY be read via the paid-free KI path — unlike the OCR
        // text path there is no deterministic fallback — so check availability BEFORE offering
        // consent, exactly like the OCR path already does. Without this, a user without AI
        // configured would consent and only then hit a generic post-consent error.
        const aiAvailable = await checkAiAvailable();
        if (!aiAvailable) {
          setState({ kind: 'error', message: de.pdf.visionUnavailable });
          return;
        }
        const { imageFileToPageImage } = await import('../pdf/renderPages');
        const image = await imageFileToPageImage(file);
        setState({ kind: 'visionOffer', images: [image] });
      } catch (error: unknown) {
        // HEIC/HEIF decodes in neither Chrome nor Firefox (no browser codec) — that specific,
        // actionable message beats the generic one. Any other decode failure (corrupt file,
        // unsupported format the OS itself can't open) falls back to the generic image error.
        if (error instanceof Error && error.message === 'IMAGE_DECODE_FAILED' && isProbablyHeic(file)) {
          setState({ kind: 'error', message: de.pdf.heicNotSupported });
        } else {
          trackError('image_decode_error', error instanceof Error ? error.message : String(error), 'PdfUpload.handleFile');
          setState({ kind: 'error', message: de.pdf.imageError });
        }
      }
      return;
    }
    track('pdf_uploaded');
    setState({ kind: 'processing' });
    try {
      const { extractStatementFromPdf } = await import('../pdf/extractPdf');
      const statement = await extractStatementFromPdf(file);
      if (statement.positions.length === 0) {
        // Deterministic parsing found nothing (unusual layout). If the text
        // plausibly is a statement and AI is available, offer a FREE AI
        // extraction (pre-paywall) instead of dead-ending at manual entry.
        const rawText = (statement.rawText ?? '').trim();
        const aiAvailable = rawText ? await checkAiAvailable() : false;
        if (rawText && aiAvailable && looksLikeStatement(rawText).plausible) {
          setState({ kind: 'ocrAiOffer', rawText });
        } else if (rawText && aiAvailable) {
          track('ocr_failed', { reason: 'not_a_statement', chars: rawText.length });
          setState({ kind: 'error', message: de.pdf.notAStatement });
        } else {
          setState({ kind: 'error', message: de.pdf.noPositionsFound });
        }
        return;
      }
      onExtracted(statement);
      setState({ kind: 'success', count: statement.positions.length });
    } catch (error: unknown) {
      // No text layer: keep the file and offer OCR rather than sending the user
      // straight to manual entry.
      if (error instanceof Error && error.message === 'NO_TEXT') {
        setState({ kind: 'scanned', file });
        return;
      }
      trackError('pdf_extract_error', error instanceof Error ? error.message : String(error), 'PdfUpload.handleFile');
      setState({ kind: 'error', message: de.pdf.generalError });
    }
  };

  const runOcr = async (file: File) => {
    track('ocr_used');
    setState({ kind: 'ocr', progress: 0 });
    try {
      const { ocrStatementFromPdf } = await import('../pdf/ocrPdf');
      let ocrDebug = '';
      const statement = await ocrStatementFromPdf(
        file,
        progress => setState({ kind: 'ocr', progress }),
        info => { ocrDebug = info; },
      );
      if (statement.positions.length === 0) {
        // Regex could not map the noisy OCR text. Offer the AI fallback if the
        // model is configured and we actually captured text; otherwise manual.
        const rawText = (statement.rawText ?? '').trim();
        const aiAvailable = await checkAiAvailable();
        // Privacy-safe telemetry: counts + engine/render diagnostics (page-render
        // error names such as the getOrInsertComputed crash), never OCR content.
        trackError('ocr_no_positions', ocrDebug, 'PdfUpload.runOcr', { chars: rawText.length, aiAvailable });
        const plausible = looksLikeStatement(rawText).plausible;
        if (rawText && aiAvailable && plausible) {
          setState({ kind: 'ocrAiOffer', rawText });
        } else if (rawText && aiAvailable && !plausible) {
          // Recognisable text, but it doesn't look like a utility statement:
          // don't burn AI tokens on it — steer to manual entry instead.
          track('ocr_failed', { reason: 'not_a_statement', chars: rawText.length });
          setState({ kind: 'error', message: de.pdf.notAStatement });
        } else {
          track('ocr_failed', { reason: 'no_positions', chars: rawText.length, aiAvailable });
          // Temporary, privacy-safe diagnostic (counts + render info, no content).
          const diag = `${rawText.length} Zeichen, KI ${aiAvailable ? 'ja' : 'nein'} | ${ocrDebug}`;
          setState({ kind: 'error', message: `${de.pdf.ocrNoPositions} (${diag})` });
        }
        return;
      }
      onExtracted(statement);
      setState({ kind: 'success', count: statement.positions.length });
    } catch (error: unknown) {
      // Surfaces the real reason (engine/model load, render) for diagnosis.
      console.error('OCR failed', error);
      trackError('ocr_exception', error instanceof Error ? error.message : String(error), 'PdfUpload.runOcr');
      track('ocr_failed', { reason: 'exception' });
      setState({ kind: 'error', message: de.pdf.ocrFailed });
    }
  };

  const runAiFromOcr = async (rawText: string) => {
    track('ai_fallback_used');
    setState({ kind: 'ocrAiRunning' });
    try {
      const statement = await runOcrExtract(rawText);
      if (statement.positions.length === 0) {
        track('ocr_failed', { reason: 'ai_no_positions' });
        setState({ kind: 'error', message: de.pdf.ocrNoPositions });
        return;
      }
      onExtracted(statement);
      setState({ kind: 'success', count: statement.positions.length });
    } catch (error: unknown) {
      // Checked before the generic catch-all (Befund I4): runOcrExtract throws RateLimitedError
      // on a 429 exactly like runVisionExtract does, but this branch used to fold it into the
      // generic "recognition failed" message — telling the user to retry the very upload that
      // just got rate-limited. de.pdf.rateLimited is written specifically for this case.
      if (error instanceof RateLimitedError) {
        setState({ kind: 'error', message: de.pdf.rateLimited });
        return;
      }
      console.error('OCR AI extract failed', error);
      trackError('ocr_ai_exception', error instanceof Error ? error.message : String(error), 'PdfUpload.runAiFromOcr');
      track('ocr_failed', { reason: 'ai_exception' });
      setState({ kind: 'error', message: de.pdf.ocrFailed });
    }
  };

  const runVision = async (images: PageImage[]) => {
    setState({ kind: 'visionRunning' });
    try {
      const statement = await runVisionExtract(images);
      if (statement.positions.length === 0) {
        setState({ kind: 'error', message: de.pdf.visionNoPositions });
        return;
      }
      onExtracted(statement);
      setState({ kind: 'success', count: statement.positions.length, note: de.pdf.fromPhotoNotice });
    } catch (error: unknown) {
      // Checked before the per-IP RateLimitedError: a shared, IP-independent daily cap being
      // exhausted needs its own honest message ("the service paused for today"), not the
      // per-user "you already did this several times today" text, which would be misleading on
      // someone's very first attempt.
      if (error instanceof CapacityExhaustedError) {
        setState({ kind: 'error', message: de.pdf.visionCapacityExhausted });
        return;
      }
      if (error instanceof RateLimitedError) {
        setState({ kind: 'error', message: de.pdf.rateLimited });
        return;
      }
      if (error instanceof ImagesTooLargeError) {
        setState({ kind: 'error', message: de.pdf.imagesTooLarge });
        return;
      }
      console.error('Vision extract failed', error);
      trackError('vision_exception', error instanceof Error ? error.message : String(error), 'PdfUpload.runVision');
      setState({ kind: 'error', message: de.pdf.visionFailed });
    }
  };

  const busy = state.kind === 'processing' || state.kind === 'ocr' || state.kind === 'ocrAiRunning' || state.kind === 'visionRunning';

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
        className={`w-full cursor-pointer rounded-card border-2 border-dashed p-10 sm:p-14 text-center transition-[border-color,background-color] duration-150 ${
          dragOver
            ? 'border-green bg-green/5'
            : 'border-line-strong bg-surface hover:border-ink-faint'
        }`}
        aria-label={de.form.pdfUpload}
      >
        <div className="flex flex-col items-center gap-3">
          {busy ? (
            <Loader2 size={34} className="text-green animate-spin" aria-hidden="true" />
          ) : (
            <span className="relative grid h-12 w-12 place-items-center">
              <span
                aria-hidden="true"
                className={`absolute inset-0 rounded-full bg-green/15 ${dragOver ? '' : 'animate-[uploadPulse_2.4s_ease-in-out_infinite]'}`}
              />
              <FileUp size={30} strokeWidth={1.8} className="relative text-green" aria-hidden="true" />
            </span>
          )}
          <p className="font-heading font-bold text-ink text-lg sm:text-xl">
            {busy ? de.form.pdfUploadProcessing : de.form.pdfUpload}
          </p>
          <p className="text-sm text-ink-soft font-body max-w-md leading-relaxed">{de.form.pdfUploadHint}</p>
        </div>
      </button>
      <p className="mt-2.5 text-center text-xs text-ink-faint font-body">{de.form.pdfUploadOptional}</p>
      <input
        ref={inputRef}
        type="file"
        id="pdf-upload"
        name="pdf-upload"
        accept={ACCEPT_ATTRIBUTE}
        aria-label={de.form.pdfUpload}
        className="hidden"
        onChange={e => void handleFile(e.target.files?.[0] ?? undefined)}
      />

      {state.kind === 'success' && (
        <p className="mt-3 flex items-start gap-2.5 rounded-input bg-surface border border-line p-3.5 text-sm text-ink font-body animate-[fadeSlideIn_0.2s_ease-out]">
          <span aria-hidden="true" className="mt-1.5 w-2 h-2 rounded-[2px] bg-ok flex-shrink-0" />
          {de.form.pdfUploadSuccess.replace('{count}', String(state.count))}{state.note ? ` ${state.note}` : ''}
        </p>
      )}
      {state.kind === 'scanned' && (
        <div className="mt-3 rounded-input bg-surface border border-line p-3.5 animate-[fadeSlideIn_0.2s_ease-out]">
          <p className="flex items-start gap-2.5 text-sm text-ink font-body">
            <span aria-hidden="true" className="mt-1.5 w-2 h-2 rounded-[2px] bg-warn flex-shrink-0" />
            {de.pdf.noTextFound}
          </p>
          <button
            type="button"
            onClick={() => void runOcr(state.file)}
            className="mt-3 inline-flex items-center gap-2 rounded-btn bg-green px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-deep active:translate-y-px transition-[background-color] duration-150 ease-out cursor-pointer"
          >
            <ScanText size={15} aria-hidden="true" />
            {de.pdf.ocrButton}
          </button>
          <p className="mt-2 text-xs text-ink-faint font-body">{de.pdf.ocrHint}</p>
        </div>
      )}
      {state.kind === 'ocr' && (
        <p className="mt-3 flex items-center gap-2.5 rounded-input bg-surface border border-line p-3.5 text-sm text-ink font-body">
          <Loader2 size={15} className="text-green animate-spin flex-shrink-0" aria-hidden="true" />
          <span className="tabular-nums">{de.pdf.ocrRunning.replace('{pct}', String(Math.round(state.progress * 100)))}</span>
        </p>
      )}
      {state.kind === 'ocrAiOffer' && (
        <div className="mt-3 rounded-input bg-surface border border-line p-3.5 animate-[fadeSlideIn_0.2s_ease-out]">
          <p className="flex items-start gap-2.5 text-sm text-ink font-body">
            <span aria-hidden="true" className="mt-1.5 w-2 h-2 rounded-[2px] bg-warn flex-shrink-0" />
            {de.pdf.ocrAiOffer}
          </p>
          <button
            type="button"
            onClick={() => void runAiFromOcr(state.rawText)}
            className="mt-3 inline-flex items-center gap-2 rounded-btn bg-green px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-deep active:translate-y-px transition-[background-color] duration-150 ease-out cursor-pointer"
          >
            <ScanText size={15} aria-hidden="true" />
            {de.pdf.ocrAiButton}
          </button>
          <p className="mt-2 text-xs text-ink-faint font-body">{de.pdf.ocrAiConsent}</p>
        </div>
      )}
      {state.kind === 'ocrAiRunning' && (
        <p className="mt-3 flex items-center gap-2.5 rounded-input bg-surface border border-line p-3.5 text-sm text-ink font-body">
          <Loader2 size={15} className="text-green animate-spin flex-shrink-0" aria-hidden="true" />
          {de.pdf.ocrAiRunning}
        </p>
      )}
      {state.kind === 'visionOffer' && (
        <div className="mt-3 rounded-input bg-surface border border-line p-3.5 animate-[fadeSlideIn_0.2s_ease-out]">
          <p className="flex items-start gap-2.5 text-sm text-ink font-body">
            <span aria-hidden="true" className="mt-1.5 w-2 h-2 rounded-[2px] bg-warn flex-shrink-0" />
            {de.pdf.visionOffer}
          </p>
          <button
            type="button"
            onClick={() => void runVision(state.images)}
            className="mt-3 inline-flex items-center gap-2 rounded-btn bg-green px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-deep active:translate-y-px transition-[background-color] duration-150 ease-out cursor-pointer"
          >
            <ScanText size={15} aria-hidden="true" />
            {de.pdf.visionButton}
          </button>
          <p className="mt-2 text-xs text-ink-faint font-body">{de.pdf.visionConsent}</p>
        </div>
      )}
      {state.kind === 'visionRunning' && (
        <p className="mt-3 flex items-center gap-2.5 rounded-input bg-surface border border-line p-3.5 text-sm text-ink font-body">
          <Loader2 size={15} className="text-green animate-spin flex-shrink-0" aria-hidden="true" />
          {de.pdf.visionRunning}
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
