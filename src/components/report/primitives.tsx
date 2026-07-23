import type { ElementType, ReactNode } from 'react';

/**
 * Geteilte Pruefbericht-Primitive: Status-Quadrat und Ledger-Zeilenkopf.
 * Reine Praesentation, keine Logik. ResultCard und der Landing-Auszug
 * (SampleReport) setzen sich aus denselben Bausteinen zusammen.
 */

interface StatusSquareProps {
  /** Farbklasse des Quadrats, z. B. "bg-ok" oder "bg-alert" */
  tone: string;
  className?: string;
}

/** 2x2-Status-Quadrat, leicht gerundet, immer rein dekorativ */
export function StatusSquare({ tone, className }: StatusSquareProps) {
  return (
    <span
      aria-hidden="true"
      className={['w-2 h-2 rounded-[2px]', tone, className].filter(Boolean).join(' ')}
    />
  );
}

interface LedgerRowHeaderProps {
  /** Element fuer den Titel (Standard: span, im Report: h4) */
  as?: ElementType;
  /** Zusatzklassen der Zeile (Abstaende, Gaps) */
  className?: string;
  /** Typografie- und Gap-Klassen des Titels */
  titleClassName: string;
  squareTone: string;
  squareClassName?: string;
  title: ReactNode;
  /** Mono-Statuslabel rechts */
  status: ReactNode;
  statusClassName: string;
}

/** Zeilenkopf einer Ledger-Zeile: Quadrat + Titel links, Mono-Status rechts */
export function LedgerRowHeader({
  as: TitleTag = 'span',
  className,
  titleClassName,
  squareTone,
  squareClassName,
  title,
  status,
  statusClassName,
}: LedgerRowHeaderProps) {
  return (
    <div className={['flex flex-wrap items-baseline justify-between', className].filter(Boolean).join(' ')}>
      <TitleTag className={`flex items-center ${titleClassName}`}>
        <StatusSquare tone={squareTone} className={squareClassName} />
        {title}
      </TitleTag>
      <span className={`font-mono text-[11px] ${statusClassName}`}>{status}</span>
    </div>
  );
}
