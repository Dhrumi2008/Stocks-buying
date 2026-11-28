import React, { useEffect, useId, useRef, useState } from 'react';
import { Info } from 'lucide-react';
import { GLOSSARY_TERMS, type TermKey } from '../data/glossary.ts';

interface TermTooltipProps {
  term: TermKey;
  label?: string;
  className?: string;
}

export function TermTooltip({ term, label, className = '' }: TermTooltipProps) {
  const entry = GLOSSARY_TERMS[term];
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLSpanElement>(null);
  const tooltipId = useId();

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent && e.key === 'Escape') {
        setOpen(false);
        return;
      }
      if (
        e instanceof MouseEvent &&
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleOutside);
    };
  }, [open]);

  if (!entry) return <span>{label ?? term}</span>;

  return (
    <span ref={containerRef} className={`relative inline-flex items-center gap-1 ${className}`}>
      {label && <span>{label}</span>}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        aria-label={`Explain ${entry.term}`}
        aria-expanded={open}
        aria-describedby={open ? tooltipId : undefined}
        className="inline-flex items-center justify-center rounded-full p-0.5 text-slate-400 hover:text-teal-700 dark:text-slate-400 dark:hover:text-teal-300 focus-visible:outline-2 focus-visible:outline-teal-600 transition-colors"
      >
        <Info className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
      {open && (
        <span
          id={tooltipId}
          role="tooltip"
          className="fixed left-4 right-4 bottom-16 z-50 sm:absolute sm:left-1/2 sm:right-auto sm:bottom-full sm:mb-2 sm:w-64 sm:-translate-x-1/2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 text-left shadow-lg text-xs leading-relaxed text-slate-700 dark:text-slate-200"
        >
          <span className="block font-semibold text-slate-900 dark:text-white mb-1">
            {entry.term}
          </span>
          <span className="block">{entry.shortDefinition}</span>
          {entry.example && (
            <span className="mt-1.5 block text-[11px] text-slate-500 dark:text-slate-400">
              Example: {entry.example}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
