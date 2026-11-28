import React, { useMemo, useState } from 'react';
import { BookOpen, Search } from 'lucide-react';
import { GLOSSARY_TERMS, LEARN_ARTICLES } from '../data/glossary.ts';

export function LearnPage() {
  const [glossaryQuery, setGlossaryQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(LEARN_ARTICLES[0]?.id ?? null);

  const filteredTerms = useMemo(() => {
    const q = glossaryQuery.trim().toLowerCase();
    const list = Object.values(GLOSSARY_TERMS);
    if (!q) return list;
    return list.filter(
      (entry) =>
        entry.term.toLowerCase().includes(q) || entry.shortDefinition.toLowerCase().includes(q),
    );
  }, [glossaryQuery]);

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
          Learn the Basics
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
          Short, jargon-free guides and a searchable glossary built for Indian students exploring the
          stock market for the first time.
        </p>
      </div>

      {/* Interactive Guides */}
      <section aria-labelledby="guides-heading" className="space-y-4">
        <h2 id="guides-heading" className="text-xl font-semibold text-slate-900 dark:text-white">
          Essential Beginner Guides
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {LEARN_ARTICLES.map((article) => {
            const isOpen = expandedId === article.id;
            return (
              <article
                key={article.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    <span>{article.tag}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{article.readTime}</span>
                  </div>
                  <h3 className="mt-1.5 text-base font-semibold text-slate-900 dark:text-white leading-snug">
                    {article.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {article.summary}
                  </p>

                  <div className="mt-3 rounded-xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200/80 dark:border-teal-900/60 px-3.5 py-2.5 text-xs text-teal-900 dark:text-teal-200 font-medium">
                    Key takeaway: {article.keyTakeaway}
                  </div>

                  {isOpen && (
                    <ul className="mt-4 space-y-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed list-disc pl-4">
                      {article.details.map((line, i) => (
                        <li key={i}>{line}</li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isOpen ? null : article.id)}
                    className="min-h-[36px] inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>{isOpen ? 'Hide details' : 'Read full explanation'}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Searchable Glossary */}
      <section aria-labelledby="glossary-heading" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2
              id="glossary-heading"
              className="text-xl font-semibold text-slate-900 dark:text-white"
            >
              Market Glossary
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tap the info icon next to any technical term across PehleShare for instant definitions.
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <label htmlFor="glossary-search" className="sr-only">
              Search glossary terms
            </label>
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="glossary-search"
              type="search"
              value={glossaryQuery}
              onChange={(e) => setGlossaryQuery(e.target.value)}
              placeholder="Filter terms (e.g. STT, DP, Volatility)..."
              className="w-full min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTerms.map((item) => (
            <div
              key={item.key}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-1.5"
            >
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{item.term}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {item.shortDefinition}
              </p>
              {item.example && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                  Example: {item.example}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
