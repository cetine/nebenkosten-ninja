/**
 * Anonyme Nutzungs-Analytik (Funnel) + Fehler-Telemetrie.
 *
 * Datenschutz-Grenze (Privacy-USP, siehe PRODUCT.md): Die Abrechnung verlaesst
 * den Browser nicht. Hier gehen AUSSCHLIESSLICH anonyme Ereigniszaehler mit einer
 * zufaelligen Besuchs-ID sowie unkritische Meta-Felder (Anzahl Positionen, grober
 * Ninja-Score-Bereich, Geraeteklasse) an den eigenen Endpoint. Keine Betraege,
 * Namen, Adressen oder Abrechnungsinhalte. Jeder Aufruf ist fire-and-forget und
 * darf die Oberflaeche niemals blockieren oder einen Fehler werfen.
 */

export type AnalyticsEvent =
  | 'check_started'
  | 'pdf_uploaded'
  | 'image_uploaded'
  | 'spreadsheet_uploaded'
  | 'ocr_used'
  | 'ocr_failed'
  | 'ai_fallback_used'
  | 'results_shown'
  | 'paywall_shown'
  | 'promo_used'
  | 'purchase_completed'
  | 'ics_downloaded';

export type ScoreBucket = 'gruen' | 'gelb' | 'rot';
type DeviceClass = 'mobile' | 'desktop';

/** Whitelisted, non-personal meta. The server re-validates this defensively. */
export type EventMeta = {
  positions?: number;
  score?: ScoreBucket;
  findings?: number;
  page?: string;
  reason?: string;
  pages?: number;
  chars?: number;
  aiAvailable?: boolean;
};

const VISIT_KEY = 'nn_visit';
const ENDPOINT = '/api/track';

function randomId(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
  } catch {
    /* fall through to the weaker id below */
  }
  return `v_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
}

/**
 * Random per-visit id (sessionStorage): lets us follow one visit through the
 * funnel without any personal identifier. It is not a persistent or cross-site
 * id and resets when the browser session ends.
 */
export function getVisitId(): string {
  try {
    const existing = sessionStorage.getItem(VISIT_KEY);
    if (existing) return existing;
    const id = randomId();
    sessionStorage.setItem(VISIT_KEY, id);
    return id;
  } catch {
    return randomId();
  }
}

function deviceClass(): DeviceClass {
  try {
    const ua = navigator.userAgent || '';
    return /Mobi|Android|iPhone|iPad|iPod/i.test(ua) ? 'mobile' : 'desktop';
  } catch {
    return 'desktop';
  }
}

/** Coarse Ninja-Score band; mirrors the result view thresholds (80 / 55). */
export function scoreBucket(score: number): ScoreBucket {
  if (score >= 80) return 'gruen';
  if (score >= 55) return 'gelb';
  return 'rot';
}

type TrackPayload =
  | { kind: 'event'; event: AnalyticsEvent; visitId: string; meta: Record<string, unknown> }
  | {
      kind: 'error';
      errorKind: string;
      message?: string;
      location?: string;
      visitId: string;
      meta: Record<string, unknown>;
    };

/** Fire-and-forget POST that never throws and never blocks the UI. Prefers
 *  sendBeacon so events survive an unload/redirect; falls back to keepalive fetch. */
function send(payload: TrackPayload): void {
  try {
    const body = JSON.stringify(payload);
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([body], { type: 'application/json' });
      if (navigator.sendBeacon(ENDPOINT, blob)) return;
    }
    void fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    }).catch(() => {
      /* telemetry is best-effort */
    });
  } catch {
    /* never let telemetry surface to the user */
  }
}

/** Records one anonymous funnel event. */
export function track(event: AnalyticsEvent, meta: EventMeta = {}): void {
  send({ kind: 'event', event, visitId: getVisitId(), meta: { device: deviceClass(), ...meta } });
}

/** Records one error-telemetry row. message/location must NOT contain user
 *  content (statement text, amounts, names). */
export function trackError(kind: string, message?: string, location?: string, meta: EventMeta = {}): void {
  send({
    kind: 'error',
    errorKind: kind,
    message,
    location,
    visitId: getVisitId(),
    meta: { device: deviceClass(), ...meta },
  });
}
