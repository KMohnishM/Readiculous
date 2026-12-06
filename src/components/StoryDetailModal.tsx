import React, { useEffect, useState } from 'react';
import {
  X,
  ExternalLink,
  Bookmark,
  BookOpen,
  Clock,
  CheckCircle2,
  Scale,
  History,
  Lightbulb,
} from 'lucide-react';
import { GEOGRAPHY_LABELS, StoryCluster } from '../types';
import { api } from '../lib/api';

interface Props {
  story: StoryCluster | null;
  onClose: () => void;
  onLibraryUpdated: () => void;
}

export default function StoryDetailModal({ story, onClose, onLibraryUpdated }: Props) {
  const [notes, setNotes] = useState('');
  const [highlights, setHighlights] = useState('');
  const [collection, setCollection] = useState('General');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    if (story) {
      setNotes(story.library?.personal_notes ?? '');
      setHighlights(story.library?.highlights ?? '');
      setCollection(story.library?.collection_name ?? 'General');
      setSavedNotice(null);
    }
  }, [story]);

  if (!story) return null;

  const handleSave = async (status: 'saved' | 'queued') => {
    setSaving(true);
    try {
      await api.saveLibraryItem({
        cluster_id: story.id,
        status,
        highlights,
        personal_notes: notes,
        collection_name: collection || 'General',
      });
      setSavedNotice(status === 'queued' ? 'Added to Read Queue' : 'Saved to Library');
      onLibraryUpdated();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/45 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[92vh] overflow-y-auto editorial-card p-6 sm:p-8 space-y-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-2.5 py-0.5 rounded-full bg-sage-soft text-sage dark:bg-sage/20 font-medium">
                {GEOGRAPHY_LABELS[story.geography] ?? story.geography}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-slatepill-soft text-slatepill dark:bg-slatepill/20 font-medium">
                {story.subject}
              </span>
              <span className="inline-flex items-center gap-1 text-slate-400">
                <Clock size={12} /> {story.reading_minutes} min read
              </span>
            </div>
            <h2 className="font-editorial text-2xl sm:text-3xl font-medium leading-tight">
              {story.title}
            </h2>
            {story.why_recommended && (
              <p className="text-xs text-slate-400">Why shown: {story.why_recommended}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <X size={20} />
          </button>
        </div>

        {/* Summary */}
        <section className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Executive Summary
          </h3>
          <p className="text-base leading-relaxed text-slate-700 dark:text-slate-200">
            {story.summary}
          </p>
        </section>

        {/* Why It Matters & Historical Context */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {story.why_it_matters && (
            <div className="rounded-2xl bg-terracotta-soft/50 dark:bg-terracotta/10 border border-terracotta/25 p-4 space-y-1.5">
              <h4 className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-terracotta">
                <Lightbulb size={13} /> Why It Matters
              </h4>
              <p className="text-sm leading-relaxed">{story.why_it_matters}</p>
            </div>
          )}
          {story.historical_context && (
            <div className="rounded-2xl bg-paper dark:bg-night border border-hairline dark:border-night-border p-4 space-y-1.5">
              <h4 className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <History size={13} /> Context &amp; Background
              </h4>
              <p className="text-sm leading-relaxed">{story.historical_context}</p>
            </div>
          )}
        </div>

        {/* Epistemic Breakdown: Facts vs Analysis vs Opinion vs Speculation */}
        <section className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Epistemic Breakdown
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {story.facts.length > 0 && (
              <div className="rounded-xl bg-sage-soft/50 dark:bg-sage/10 border border-sage/25 p-3.5 space-y-1.5">
                <h4 className="inline-flex items-center gap-1.5 text-xs font-semibold text-sage">
                  <CheckCircle2 size={13} /> Verified Facts
                </h4>
                <ul className="text-xs space-y-1 list-disc pl-4">
                  {story.facts.map((f, i) => (
                    <li key={i}>{f}</li>
                  ))}
                </ul>
              </div>
            )}
            {story.analysis.length > 0 && (
              <div className="rounded-xl bg-slatepill-soft/60 dark:bg-slatepill/10 border border-slatepill/25 p-3.5 space-y-1.5">
                <h4 className="text-xs font-semibold text-slatepill">Analysis</h4>
                <ul className="text-xs space-y-1 list-disc pl-4">
                  {story.analysis.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              </div>
            )}
            {story.opinions.length > 0 && (
              <div className="rounded-xl bg-ochre-soft/60 dark:bg-ochre/10 border border-ochre/25 p-3.5 space-y-1.5">
                <h4 className="text-xs font-semibold text-ochre">Opinions</h4>
                <ul className="text-xs space-y-1 list-disc pl-4">
                  {story.opinions.map((o, i) => (
                    <li key={i}>{o}</li>
                  ))}
                </ul>
              </div>
            )}
            {story.speculation.length > 0 && (
              <div className="rounded-xl bg-paper dark:bg-night border border-hairline dark:border-night-border p-3.5 space-y-1.5">
                <h4 className="text-xs font-semibold text-slate-500">Speculation / Projections</h4>
                <ul className="text-xs space-y-1 list-disc pl-4">
                  {story.speculation.map((sp, i) => (
                    <li key={i}>{sp}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>

        {/* Multiple Perspectives */}
        {story.perspectives.length > 0 && (
          <section className="space-y-2">
            <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <Scale size={13} /> Perspectives
            </h3>
            <ul className="rounded-xl bg-paper dark:bg-night border border-hairline dark:border-night-border p-4 space-y-1.5 text-sm">
              {story.perspectives.map((p, i) => (
                <li key={i} className="leading-relaxed">
                  • {p}
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Traceable Original Sources */}
        <section className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Original Sources ({story.sources.length})
          </h3>
          <div className="space-y-1.5">
            {story.sources.map((src, i) => (
              <a
                key={i}
                href={src.url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between gap-3 p-3 rounded-xl bg-paper dark:bg-night border border-hairline dark:border-night-border hover:border-terracotta transition-colors text-xs"
              >
                <div className="min-w-0">
                  <span className="font-semibold text-terracotta">{src.publisher}</span>
                  <p className="text-slate-600 dark:text-slate-300 truncate">{src.title}</p>
                </div>
                <ExternalLink size={14} className="shrink-0 text-slate-400" />
              </a>
            ))}
          </div>
        </section>

        {/* Personal Highlights & Notes (Library) */}
        <section className="pt-4 border-t border-hairline dark:border-night-border space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Personal Notes &amp; Highlights
            </h3>
            {savedNotice && <span className="text-xs text-sage font-medium">{savedNotice}</span>}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <textarea
              value={highlights}
              onChange={(e) => setHighlights(e.target.value)}
              placeholder="Key excerpt or quote worth remembering..."
              rows={2}
              className="editorial-input resize-none"
            />
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Your thoughts or takeaway..."
              rows={2}
              className="editorial-input resize-none"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <input
              type="text"
              value={collection}
              onChange={(e) => setCollection(e.target.value)}
              placeholder="Collection (e.g. AI, India Policy, Vizag)"
              className="editorial-input py-1.5 px-3 text-xs w-56"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave('queued')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-hairline dark:border-night-border text-xs font-medium hover:border-slatepill"
              >
                <BookOpen size={14} /> Add to Read Queue
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave('saved')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-terracotta text-white text-xs font-medium hover:opacity-90"
              >
                <Bookmark size={14} /> {saving ? 'Saving...' : 'Save to Library'}
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
